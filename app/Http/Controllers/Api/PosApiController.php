<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use App\Models\Product;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Supplier;
use App\Models\Table;
use App\Models\Voucher;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\Warehouse;
use Illuminate\Support\Facades\DB;

class PosApiController extends Controller
{
    /**
     * Catalog pull for the mobile app. The app's SQLite mirror expects a FLAT
     * shape (stock scalar, sku, price, is_unlimited) that differs from our
     * normalized schema, so we map explicitly here:
     *   price        <- selling_price
     *   sku          <- code
     *   stock        <- SUM(product_stocks.quantity)
     *   is_unlimited <- unlimited_stock
     * plus variants[] / modifiers[] relations for the POS screen.
     */
    public function getProducts(Request $request)
    {
        $products = Product::with(['category', 'stocks', 'variants', 'modifiers'])
            ->get()
            ->map(function ($p) {
                return [
                    'id'            => $p->id,
                    'name'          => $p->name,
                    'price'         => $p->selling_price,
                    'selling_price' => $p->selling_price,
                    'cost_price'    => $p->cost_price,
                    'sku'           => $p->code,
                    'code'          => $p->code,
                    'barcode'       => $p->barcode,
                    'stock'         => (int) $p->stocks->sum('quantity'),
                    'stock_minimum' => $p->stock_minimum,
                    'unit'          => $p->unit,
                    'description'   => $p->description,
                    'category_id'   => $p->category_id,
                    'category'      => $p->category ? ['id' => $p->category->id, 'name' => $p->category->name] : null,
                    'image'         => $p->image,
                    'has_variants'  => (bool) $p->has_variants,
                    'variants'      => $p->variants,
                    'is_unlimited'  => (bool) $p->unlimited_stock,
                    'modifiers'     => $p->modifiers,
                    'is_active'     => (bool) $p->is_active,
                ];
            });

        return response()->json(['status' => 'success', 'data' => $products]);
    }

    public function getCategories(Request $request)
    {
        return response()->json(['status' => 'success', 'data' => Category::all()]);
    }

    public function getCustomers(Request $request)
    {
        return response()->json(['status' => 'success', 'data' => Customer::all()]);
    }

    public function getSuppliers(Request $request)
    {
        return response()->json(['status' => 'success', 'data' => Supplier::all()]);
    }

    /**
     * Tables table has only id/name/status. The app hides rows where is_active!=1
     * and defaults capacity, so synthesize both to keep tables visible offline.
     */
    public function getTables(Request $request)
    {
        $tables = Table::all()->map(function ($t) {
            return [
                'id'        => $t->id,
                'name'      => $t->name,
                'status'    => $t->status ?: 'available',
                'capacity'  => null,
                'is_active' => true,
            ];
        });

        return response()->json(['status' => 'success', 'data' => $tables]);
    }

    public function getVouchers(Request $request)
    {
        return response()->json(['status' => 'success', 'data' => Voucher::all()]);
    }

    /**
     * Single online transaction (used when the device is online at checkout).
     * Offline batches go through SyncApiController@push instead.
     */
    public function storeTransaction(Request $request)
    {
        $request->validate([
            'items' => 'required|array',
            'items.*.id' => 'required|exists:products,id',
            'items.*.qty' => 'required|numeric|min:1',
            'items.*.price' => 'required|numeric|min:0',
            'total' => 'required|numeric|min:0',
            'paid' => 'required|numeric|min:0',
            'payment_type' => 'required|string',
        ]);

        try {
            DB::beginTransaction();

            $subtotal = $request->total;
            $paid = $request->paid;
            $change = max(0, $paid - $subtotal);

            $warehouseId = Warehouse::where('is_default', true)->value('id')
                ?? Warehouse::orderBy('id')->value('id')
                ?? 1;
            $customerId = $request->customer_id ?? null;
            $shift = $request->user()->shifts()->where('status', 'open')->first();

            $sale = Sale::create([
                'invoice_number' => Sale::generateInvoiceNumber(),
                'customer_id' => $customerId,
                'warehouse_id' => $warehouseId,
                'user_id' => $request->user()->id,
                'shift_id' => $shift ? $shift->id : null,
                'sale_date' => now()->toDateString(),
                'subtotal' => $subtotal,
                'discount_amount' => 0,
                'discount_percent' => 0,
                'tax' => 0,
                'total' => $subtotal,
                'paid' => min($paid, $subtotal),
                'change_amount' => $change,
                'profit' => 0,
                'payment_type' => $request->payment_type,
                'payment_status' => $paid >= $subtotal ? 'paid' : ($paid > 0 ? 'partial' : 'unpaid'),
                'status' => 'completed',
            ]);

            $totalProfit = 0;
            foreach ($request->items as $item) {
                $product = Product::find($item['id']);
                $itemSubtotal = $item['price'] * $item['qty'];
                $itemProfit = ($item['price'] - $product->cost_price) * $item['qty'];
                $totalProfit += $itemProfit;

                SaleDetail::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                    'quantity' => $item['qty'],
                    'unit_price' => $item['price'],
                    'cost_price' => $product->cost_price,
                    'discount' => 0,
                    'subtotal' => $itemSubtotal,
                    'profit' => $itemProfit,
                ]);

                if (!$product->unlimited_stock) {
                    $stock = \App\Models\ProductStock::firstOrCreate(
                        ['product_id' => $product->id, 'product_variant_id' => null, 'warehouse_id' => $warehouseId],
                        ['quantity' => 0]
                    );
                    $stock->decrement('quantity', $item['qty']);
                }
            }

            $sale->update(['profit' => $totalProfit]);
            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Transaksi berhasil disimpan',
                'data' => $sale,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menyimpan transaksi: ' . $e->getMessage(),
            ], 500);
        }
    }
}
