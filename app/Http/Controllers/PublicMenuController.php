<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\ModifierOption;
use App\Models\Product;
use App\Models\ProductStock;
use App\Models\ProductVariant;
use App\Models\SelfOrder;
use App\Models\SelfOrderItem;
use App\Models\Setting;
use App\Models\Table;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class PublicMenuController extends Controller
{
    public function index(Request $request)
    {
        $enabled = Setting::get('qr_menu_enabled', '1') === '1';

        $store = [
            'name' => Setting::get('store_name', tenant('name') ?? 'Toko'),
            'address' => Setting::get('store_address', ''),
            'phone' => Setting::get('store_phone', ''),
            'logo' => Setting::get('store_logo', ''),
            'theme_color' => Setting::get('qr_menu_theme_color', '#0059D9'),
            'slogan' => Setting::get('qr_menu_slogan', 'Scan, pesan langsung dari meja Anda'),
            'online_order_enabled' => Setting::get('qr_menu_online_order_enabled', '1') === '1',
            'tax_rate' => (float) Setting::get('tax_rate', 0),
        ];

        if (!$enabled) {
            return Inertia::render('PublicMenu/Index', [
                'enabled' => false,
                'store' => $store,
                'categories' => [],
                'products' => [],
                'tables' => [],
                'selectedTable' => null,
            ]);
        }

        $categories = Category::orderBy('name')->get(['id', 'name']);

        $products = Product::with([
            'category:id,name',
            'variants:id,product_id,name,price',
            'modifiers.options',
            'stocks:id,product_id,product_variant_id,warehouse_id,quantity',
        ])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(function (Product $product) {
                $totalStock = $product->unlimited_stock
                    ? 999999
                    : (int) $product->stocks->sum('quantity');

                return [
                    'id' => $product->id,
                    'category_id' => $product->category_id,
                    'category_name' => $product->category?->name ?? 'Lainnya',
                    'name' => $product->name,
                    'description' => $product->description,
                    'selling_price' => (float) $product->selling_price,
                    'image' => $product->image,
                    'unlimited_stock' => (bool) $product->unlimited_stock,
                    'has_variants' => (bool) $product->has_variants,
                    'stock' => $totalStock,
                    'variants' => $product->variants->map(function ($v) use ($product) {
                        $vStock = $product->unlimited_stock
                            ? 999999
                            : (int) $product->stocks->where('product_variant_id', $v->id)->sum('quantity');
                        return [
                            'id' => $v->id,
                            'name' => $v->name,
                            'price' => (float) $v->price,
                            'stock' => $vStock,
                        ];
                    })->values(),
                    'modifiers' => $product->modifiers->map(function ($m) {
                        return [
                            'id' => $m->id,
                            'name' => $m->name,
                            'is_required' => (bool) ($m->is_required ?? false),
                            'is_multiple' => (bool) ($m->is_multiple ?? true),
                            'options' => $m->options->map(function ($o) {
                                return [
                                    'id' => $o->id,
                                    'name' => $o->name,
                                    'price' => (float) $o->price,
                                ];
                            })->values(),
                        ];
                    })->values(),
                ];
            })
            ->values();

        $tables = Table::orderBy('name')->get(['id', 'name', 'status']);

        $selectedTable = null;
        if ($request->filled('table')) {
            $q = $request->query('table');
            $selectedTable = $tables->first(function ($t) use ($q) {
                return (string) $t->id === (string) $q || strcasecmp($t->name, (string) $q) === 0;
            });
        }

        return Inertia::render('PublicMenu/Index', [
            'enabled' => true,
            'store' => $store,
            'categories' => $categories,
            'products' => $products,
            'tables' => $tables,
            'selectedTable' => $selectedTable,
        ]);
    }

    public function storeOrder(Request $request)
    {
        if (Setting::get('qr_menu_enabled', '1') !== '1' || Setting::get('qr_menu_online_order_enabled', '1') !== '1') {
            return response()->json([
                'message' => 'Self-order sedang dinonaktifkan oleh toko.',
            ], 403);
        }

        $validated = $request->validate([
            'customer_name' => 'required|string|max:120',
            'customer_phone' => 'nullable|string|max:40',
            'order_type' => 'required|in:dine_in,takeaway',
            'table_id' => 'nullable|integer|exists:tables,id',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1|max:50',
            'items.*.product_id' => 'required|integer',
            'items.*.product_variant_id' => 'nullable|integer',
            'items.*.quantity' => 'required|integer|min:1|max:99',
            'items.*.modifier_option_ids' => 'nullable|array',
            'items.*.modifier_option_ids.*' => 'integer',
            'items.*.notes' => 'nullable|string|max:255',
        ]);

        $order = DB::transaction(function () use ($validated) {
            $table = null;
            if (!empty($validated['table_id'])) {
                $table = Table::find($validated['table_id']);
            }

            $preparedItems = [];
            $stockDemand = []; // key: "product_id:variant_id" => qty
            $subtotal = 0;

            foreach ($validated['items'] as $idx => $itemData) {
                $product = Product::with(['variants', 'modifiers.options'])
                    ->where('id', $itemData['product_id'])
                    ->where('is_active', true)
                    ->first();

                if (!$product) {
                    throw ValidationException::withMessages([
                        "items.{$idx}" => 'Produk tidak ditemukan atau sedang nonaktif.',
                    ]);
                }

                $variant = null;
                if (!empty($itemData['product_variant_id'])) {
                    $variant = ProductVariant::where('id', $itemData['product_variant_id'])
                        ->where('product_id', $product->id)
                        ->first();
                    if (!$variant) {
                        throw ValidationException::withMessages([
                            "items.{$idx}" => "Varian untuk {$product->name} tidak valid.",
                        ]);
                    }
                } elseif ($product->has_variants && $product->variants->isNotEmpty()) {
                    throw ValidationException::withMessages([
                        "items.{$idx}" => "Silakan pilih varian untuk {$product->name}.",
                    ]);
                }

                $basePrice = $variant ? (float) $variant->price : (float) $product->selling_price;
                $costPrice = (float) $product->cost_price;

                // Authoritative modifier pricing from DB
                $selectedModifiers = [];
                $modifierTotal = 0;
                $optionIds = $itemData['modifier_option_ids'] ?? [];
                if (!empty($optionIds)) {
                    $allowedModifierIds = $product->modifiers->pluck('id')->all();
                    $options = ModifierOption::whereIn('id', $optionIds)
                        ->whereIn('product_modifier_id', $allowedModifierIds)
                        ->get();

                    foreach ($options as $opt) {
                        $price = (float) $opt->price;
                        $modifierTotal += $price;
                        $selectedModifiers[] = [
                            'id' => $opt->id,
                            'name' => $opt->name,
                            'price' => $price,
                        ];
                    }
                }

                $qty = (int) $itemData['quantity'];
                if (!$product->unlimited_stock) {
                    $key = $product->id . ':' . ($variant ? $variant->id : '0');
                    $stockDemand[$key] = ($stockDemand[$key] ?? 0) + $qty;

                    $availableQuery = ProductStock::where('product_id', $product->id);
                    if ($variant) {
                        $availableQuery->where('product_variant_id', $variant->id);
                    }
                    $available = (int) $availableQuery->sum('quantity');

                    if ($stockDemand[$key] > $available) {
                        $label = $product->name . ($variant ? " ({$variant->name})" : '');
                        throw ValidationException::withMessages([
                            "items.{$idx}" => "Stok {$label} tidak mencukupi (tersisa {$available}).",
                        ]);
                    }
                }

                $unitPrice = $basePrice + $modifierTotal;
                $lineSubtotal = $unitPrice * $qty;
                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product_id' => $product->id,
                    'product_variant_id' => $variant?->id,
                    'product_name' => $product->name,
                    'variant_name' => $variant?->name,
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                    'cost_price' => $costPrice,
                    'subtotal' => $lineSubtotal,
                    'modifiers' => $selectedModifiers,
                    'notes' => $itemData['notes'] ?? null,
                ];
            }

            $taxRate = (float) Setting::get('tax_rate', 0);
            $tax = $taxRate > 0 ? round($subtotal * ($taxRate / 100), 2) : 0;
            $total = $subtotal + $tax;

            $selfOrder = SelfOrder::create([
                'order_code' => SelfOrder::generateOrderCode(),
                'table_id' => $table?->id,
                'table_name' => $table?->name,
                'order_type' => $validated['order_type'],
                'customer_name' => trim($validated['customer_name']),
                'customer_phone' => isset($validated['customer_phone']) ? trim($validated['customer_phone']) : null,
                'notes' => isset($validated['notes']) ? trim($validated['notes']) : null,
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => $total,
                'status' => 'pending',
            ]);

            foreach ($preparedItems as $pi) {
                $selfOrder->items()->create($pi);
            }

            return $selfOrder->load(['items', 'table']);
        });

        return response()->json([
            'message' => 'Pesanan berhasil dikirim ke kasir!',
            'order_code' => $order->order_code,
            'order' => $order,
        ], 201);
    }

    public function orderStatus(string $code)
    {
        $order = SelfOrder::with([
            'items',
            'table:id,name',
            'sale:id,invoice_number,kitchen_status,status',
        ])->where('order_code', $code)->first();

        if (!$order) {
            return response()->json(['message' => 'Pesanan tidak ditemukan.'], 404);
        }

        return response()->json([
            'order' => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'customer_name' => $order->customer_name,
                'order_type' => $order->order_type,
                'table_name' => $order->table?->name ?? $order->table_name,
                'status' => $order->status,
                'kitchen_status' => $order->sale?->kitchen_status,
                'invoice_number' => $order->sale?->invoice_number,
                'reject_reason' => $order->reject_reason,
                'subtotal' => (float) $order->subtotal,
                'tax' => (float) $order->tax,
                'total' => (float) $order->total,
                'notes' => $order->notes,
                'created_at' => $order->created_at?->toIso8601String(),
                'items' => $order->items->map(fn ($i) => [
                    'id' => $i->id,
                    'product_name' => $i->product_name,
                    'variant_name' => $i->variant_name,
                    'quantity' => $i->quantity,
                    'unit_price' => (float) $i->unit_price,
                    'subtotal' => (float) $i->subtotal,
                    'modifiers' => $i->modifiers ?? [],
                    'notes' => $i->notes,
                ]),
            ],
        ]);
    }
}
