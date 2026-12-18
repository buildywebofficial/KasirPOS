<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Supplier;
use App\Models\Product;
use App\Models\ProductStock;
use App\Models\Warehouse;
use App\Models\Setting;
use App\Models\PaymentMethod;
use Illuminate\Support\Str;

/**
 * Catalog write-back for the mobile app's offline outbox (SyncService.drainOutbox).
 * Each method mirrors exactly one enqueued op: create/update/delete of
 * categories/customers/suppliers/products, absolute stock adjust, settings upsert,
 * and payment-method create/toggle/delete.
 *
 * Responses use the {status, data} envelope; the app reads the new id via
 * data.id (SyncService._extractServerId) to reconcile its local negative id.
 *
 * Open to any authenticated tenant user (like /sync/push and the pull endpoints):
 * the app RBAC-gates these screens client-side, and gating server-side by a
 * permission the cashier lacks would 403 -> dead-letter their offline edits.
 */
class ManageApiController extends Controller
{
    use \App\Traits\ChecksTenantLimits;

    /** Default warehouse id (mirrors Sync/PosApiController resolution). */
    private function warehouseId(): int
    {
        return Warehouse::where('is_default', true)->value('id')
            ?? Warehouse::orderBy('id')->value('id')
            ?? 1;
    }

    /** Set product_stocks.quantity to an ABSOLUTE value for the default warehouse. */
    private function setStock(int $productId, float $qty): void
    {
        $stock = ProductStock::firstOrCreate(
            ['product_id' => $productId, 'product_variant_id' => null, 'warehouse_id' => $this->warehouseId()],
            ['quantity' => 0]
        );
        $stock->update(['quantity' => $qty]);
    }

    private function ok($data = null, ?string $message = null)
    {
        $body = ['status' => 'success'];
        if ($message !== null) {
            $body['message'] = $message;
        }
        $body['data'] = $data;
        return response()->json($body);
    }

    // ==================== Categories ====================
    public function storeCategory(Request $request)
    {
        $data = $request->validate(['name' => 'required|string|max:255']);
        $cat = Category::create([
            'name'        => $data['name'],
            'description' => $request->input('description'),
            'is_active'   => $request->boolean('is_active', true),
        ]);
        return $this->ok($cat);
    }

    public function updateCategory(Request $request, $id)
    {
        $cat = Category::findOrFail($id);
        $cat->update([
            'name'        => $request->input('name', $cat->name),
            'description' => $request->input('description', $cat->description),
            'is_active'   => $request->boolean('is_active', (bool) $cat->is_active),
        ]);
        return $this->ok($cat);
    }

    public function destroyCategory($id)
    {
        $cat = Category::findOrFail($id);
        if (Product::where('category_id', $id)->exists()) {
            return response()->json(['status' => 'error', 'message' => 'Kategori sedang dipakai produk.'], 409);
        }
        $cat->delete();
        return $this->ok(null, 'Kategori dihapus');
    }

    // ==================== Customers ====================
    public function storeCustomer(Request $request)
    {
        $data = $request->validate(['name' => 'required|string|max:255']);
        $cust = Customer::create([
            'name'      => $data['name'],
            'email'     => $request->input('email'),
            'phone'     => $request->input('phone'),
            'address'   => $request->input('address'),
            'type'      => $request->input('type', 'umum'),
            'is_active' => $request->boolean('is_active', true),
        ]);
        return $this->ok($cust);
    }

    public function updateCustomer(Request $request, $id)
    {
        $cust = Customer::findOrFail($id);
        $cust->update([
            'name'      => $request->input('name', $cust->name),
            'email'     => $request->input('email', $cust->email),
            'phone'     => $request->input('phone', $cust->phone),
            'address'   => $request->input('address', $cust->address),
            'type'      => $request->input('type', $cust->type),
            'is_active' => $request->boolean('is_active', (bool) $cust->is_active),
        ]);
        return $this->ok($cust);
    }

    public function destroyCustomer($id)
    {
        Customer::findOrFail($id)->delete();
        return $this->ok(null, 'Pelanggan dihapus');
    }

    // ============ Suppliers (company/email NOT in $fillable -> set explicitly) ============
    public function storeSupplier(Request $request)
    {
        $request->validate(['name' => 'required|string|max:255']);
        $s = new Supplier();
        $s->name = $request->input('name');
        $s->company = $request->input('company');
        $s->email = $request->input('email');
        $s->phone = $request->input('phone');
        $s->address = $request->input('address');
        $s->is_active = $request->boolean('is_active', true);
        $s->save();
        return $this->ok($s);
    }

    public function updateSupplier(Request $request, $id)
    {
        $s = Supplier::findOrFail($id);
        $s->name = $request->input('name', $s->name);
        $s->company = $request->input('company', $s->company);
        $s->email = $request->input('email', $s->email);
        $s->phone = $request->input('phone', $s->phone);
        $s->address = $request->input('address', $s->address);
        $s->is_active = $request->boolean('is_active', (bool) $s->is_active);
        $s->save();
        return $this->ok($s);
    }

    public function destroySupplier($id)
    {
        Supplier::findOrFail($id)->delete();
        return $this->ok(null, 'Supplier dihapus');
    }

    // ==================== Products ====================
    /** Map the app's flat product payload to our normalized columns. */
    private function productAttrs(Request $request): array
    {
        // Null out a category that doesn't exist yet (e.g. offline-created, unsynced)
        // so the FK never 500s -> product is created uncategorized instead of lost.
        $catId = $request->input('category_id');
        $catId = (!empty($catId) && Category::whereKey($catId)->exists()) ? (int) $catId : null;

        return [
            'category_id'     => $catId,
            'barcode'         => $request->input('barcode'),
            'code'            => $request->input('code', $request->input('sku')),
            'name'            => $request->input('name'),
            'description'     => $request->input('description'),
            'unit'            => $request->input('unit', 'pcs'),
            'cost_price'      => (float) $request->input('cost_price', 0),
            'selling_price'   => (float) $request->input('selling_price', $request->input('price', 0)),
            'stock_minimum'   => (int) $request->input('stock_minimum', 5),
            'unlimited_stock' => $request->boolean('is_unlimited', false),
            'expiry_date'     => $request->input('expiry_date') ?: null,
            'is_active'       => $request->boolean('is_active', true),
            'has_variants'    => $request->boolean('has_variants', false),
        ];
    }

    public function storeProduct(Request $request)
    {
        $this->authorizeLimit('max_products', Product::count(), 'Produk');

        $request->validate(['name' => 'required|string|max:255']);
        $attrs = $this->productAttrs($request);
        $product = Product::create($attrs);

        // Initial stock -> product_stocks (skip unlimited / variant products).
        if (!$attrs['unlimited_stock'] && !$attrs['has_variants']) {
            $this->setStock($product->id, (float) $request->input('stock', 0));
        }
        return $this->ok($product);
    }

    public function updateProduct(Request $request, $id)
    {
        $product = Product::findOrFail($id);
        $attrs = $this->productAttrs($request);

        // Only these may be intentionally cleared to null; keep current value otherwise.
        $nullable = ['category_id', 'expiry_date', 'barcode', 'description'];
        foreach ($attrs as $k => $v) {
            if ($v === null && !in_array($k, $nullable, true)) {
                $attrs[$k] = $product->{$k};
            }
        }
        $product->update($attrs);

        // App is source of truth for its scalar stock -> set absolute on edit.
        if (!$attrs['unlimited_stock'] && !$attrs['has_variants'] && $request->has('stock')) {
            $this->setStock($product->id, (float) $request->input('stock', 0));
        }
        return $this->ok($product);
    }

    public function destroyProduct($id)
    {
        Product::findOrFail($id)->delete();
        return $this->ok(null, 'Produk dihapus');
    }

    // ==================== Stock adjust (absolute) ====================
    public function adjustStock(Request $request)
    {
        $data = $request->validate([
            'product_id'   => 'required',
            'actual_stock' => 'required|numeric',
        ]);
        $product = Product::find($data['product_id']);
        if (!$product) {
            return response()->json(['status' => 'error', 'message' => 'Produk tidak ditemukan.'], 404);
        }
        if (!$product->unlimited_stock) {
            $this->setStock($product->id, (float) $data['actual_stock']);
        }
        return $this->ok(null, 'Stok disesuaikan');
    }

    // ==================== Settings (key/value/group upsert) ====================
    public function storeSettings(Request $request)
    {
        foreach ($request->input('settings', []) as $s) {
            if (!isset($s['key'])) {
                continue;
            }
            Setting::updateOrCreate(
                ['key' => $s['key']],
                ['value' => $s['value'] ?? null, 'group' => $s['group'] ?? null]
            );
        }
        return $this->ok(null, 'Pengaturan disimpan');
    }

    // ==================== Payment methods ====================
    public function storePaymentMethod(Request $request)
    {
        $request->validate(['name' => 'required|string|max:255']);
        $name = $request->input('name');
        $code = $request->input('code') ?: Str::slug($name, '_');
        $pm = PaymentMethod::create([
            'name'      => $name,
            'code'      => $code,
            'is_active' => $request->boolean('is_active', true),
        ]);
        return $this->ok($pm);
    }

    public function togglePaymentMethod($id)
    {
        $pm = PaymentMethod::findOrFail($id);
        $pm->is_active = !$pm->is_active;
        $pm->save();
        return $this->ok($pm);
    }

    public function destroyPaymentMethod($id)
    {
        PaymentMethod::findOrFail($id)->delete();
        return $this->ok(null, 'Metode bayar dihapus');
    }
}
