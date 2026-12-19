<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductStock;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\SelfOrder;
use App\Models\Setting;
use App\Models\Table;
use App\Models\Warehouse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class QrMenuController extends Controller
{
    public function index(Request $request)
    {
        $settings = [
            'qr_menu_enabled' => Setting::get('qr_menu_enabled', '1') === '1',
            'qr_menu_online_order_enabled' => Setting::get('qr_menu_online_order_enabled', '1') === '1',
            'qr_menu_theme_color' => Setting::get('qr_menu_theme_color', '#0059D9'),
            'qr_menu_slogan' => Setting::get('qr_menu_slogan', 'Scan, pesan langsung dari meja Anda'),
        ];

        $tables = Table::orderBy('name')->get(['id', 'name', 'status']);

        $recentOrders = SelfOrder::with(['items', 'table:id,name', 'sale:id,invoice_number,kitchen_status'])
            ->orderByRaw("FIELD(status, 'pending', 'accepted', 'rejected', 'cancelled')")
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        return Inertia::render('QrMenu/Index', [
            'settings' => $settings,
            'tables' => $tables,
            'recentOrders' => $recentOrders,
            'publicMenuUrl' => url('/menu'),
            'storeName' => Setting::get('store_name', tenant('name') ?? 'Toko'),
        ]);
    }

    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'qr_menu_enabled' => 'required|boolean',
            'qr_menu_online_order_enabled' => 'required|boolean',
            'qr_menu_theme_color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'qr_menu_slogan' => 'nullable|string|max:160',
        ]);

        Setting::set('qr_menu_enabled', $validated['qr_menu_enabled'] ? '1' : '0', 'qr_menu');
        Setting::set('qr_menu_online_order_enabled', $validated['qr_menu_online_order_enabled'] ? '1' : '0', 'qr_menu');
        Setting::set('qr_menu_theme_color', $validated['qr_menu_theme_color'], 'qr_menu');
        Setting::set('qr_menu_slogan', trim((string) ($validated['qr_menu_slogan'] ?? '')), 'qr_menu');

        return redirect()->back()->with('success', 'Pengaturan QR Menu berhasil disimpan.');
    }

    public function storeTable(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:60|unique:tables,name',
        ]);

        Table::create([
            'name' => trim($validated['name']),
            'status' => 'available',
        ]);

        return redirect()->back()->with('success', 'Meja berhasil ditambahkan.');
    }

    public function destroyTable(Table $table)
    {
        $table->delete();
        return redirect()->back()->with('success', 'Meja berhasil dihapus.');
    }

    public function listOrders(Request $request)
    {
        $orders = SelfOrder::with(['items', 'table:id,name', 'sale:id,invoice_number,kitchen_status'])
            ->where(function ($q) {
                $q->where('status', 'pending')
                    ->orWhere('created_at', '>=', now()->subHours(24));
            })
            ->orderByRaw("FIELD(status, 'pending', 'accepted', 'rejected', 'cancelled')")
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        $pendingCount = $orders->where('status', 'pending')->count();

        return response()->json([
            'pending_count' => $pendingCount,
            'orders' => $orders,
        ]);
    }

    public function acceptOrder(Request $request, SelfOrder $selfOrder)
    {
        try {
            $result = DB::transaction(function () use ($request, $selfOrder) {
                $order = SelfOrder::with('items')
                    ->where('id', $selfOrder->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($order->status !== 'pending') {
                    return ['conflict' => true, 'order' => $order];
                }

                $warehouse = Warehouse::orderBy('id')->first();
                $totalProfit = 0;

                // Validate & deduct stock atomically
                foreach ($order->items as $item) {
                    $product = Product::find($item->product_id);
                    if ($product && !$product->unlimited_stock) {
                        $stockQuery = ProductStock::where('product_id', $product->id);
                        if ($item->product_variant_id) {
                            $stockQuery->where('product_variant_id', $item->product_variant_id);
                        }
                        if ($warehouse) {
                            $stockQuery->orderByRaw('CASE WHEN warehouse_id = ? THEN 0 ELSE 1 END', [$warehouse->id]);
                        }
                        $stockRows = $stockQuery->orderByDesc('quantity')->lockForUpdate()->get();
                        $totalAvailable = (int) $stockRows->sum('quantity');

                        if ($totalAvailable < $item->quantity) {
                            $label = $item->product_name . ($item->variant_name ? " ({$item->variant_name})" : '');
                            throw ValidationException::withMessages([
                                'stock' => "Stok {$label} tidak mencukupi (tersisa {$totalAvailable}, butuh {$item->quantity}).",
                            ]);
                        }

                        $remaining = (int) $item->quantity;
                        foreach ($stockRows as $stockRow) {
                            if ($remaining <= 0) {
                                break;
                            }
                            $deduct = min($remaining, max(0, (int) $stockRow->quantity));
                            if ($deduct > 0) {
                                $stockRow->decrement('quantity', $deduct);
                                $remaining -= $deduct;
                            }
                        }
                    }

                    $lineProfit = ((float) $item->unit_price - (float) $item->cost_price) * (int) $item->quantity;
                    $totalProfit += $lineProfit;
                }

                $noteParts = ["[QR Self-Order {$order->order_code}] {$order->customer_name}"];
                if ($order->customer_phone) {
                    $noteParts[] = "WA: {$order->customer_phone}";
                }
                if ($order->notes) {
                    $noteParts[] = $order->notes;
                }

                $sale = Sale::create([
                    'invoice_number' => Sale::generateInvoiceNumber(),
                    'uuid' => (string) Str::uuid(),
                    'warehouse_id' => $warehouse?->id,
                    'user_id' => $request->user()?->id,
                    'sale_date' => now()->toDateString(),
                    'subtotal' => $order->subtotal,
                    'discount_amount' => 0,
                    'discount_percent' => 0,
                    'tax' => $order->tax,
                    'total' => $order->total,
                    'paid' => $order->total,
                    'change_amount' => 0,
                    'profit' => $totalProfit,
                    'payment_type' => 'cash',
                    'payment_status' => 'paid',
                    'status' => 'completed',
                    'order_type' => $order->order_type,
                    'table_id' => $order->table_id,
                    'kitchen_status' => 'pending',
                    'notes' => implode(' | ', $noteParts),
                ]);

                foreach ($order->items as $item) {
                    SaleDetail::create([
                        'sale_id' => $sale->id,
                        'product_id' => $item->product_id,
                        'product_variant_id' => $item->product_variant_id,
                        'quantity' => $item->quantity,
                        'unit_price' => $item->unit_price,
                        'cost_price' => $item->cost_price,
                        'discount' => 0,
                        'subtotal' => $item->subtotal,
                        'profit' => ((float) $item->unit_price - (float) $item->cost_price) * (int) $item->quantity,
                        'modifiers' => $item->modifiers ?? [],
                        'notes' => $item->notes,
                    ]);
                }

                $order->update([
                    'status' => 'accepted',
                    'sale_id' => $sale->id,
                    'processed_by' => $request->user()?->id,
                    'processed_at' => now(),
                ]);

                return [
                    'conflict' => false,
                    'order' => $order->fresh(['items', 'table:id,name', 'sale:id,invoice_number,kitchen_status']),
                    'sale' => $sale,
                ];
            });
        } catch (ValidationException $e) {
            return response()->json([
                'message' => collect($e->errors())->flatten()->first() ?? 'Stok tidak mencukupi.',
                'errors' => $e->errors(),
            ], 422);
        }

        if ($result['conflict']) {
            return response()->json([
                'message' => 'Pesanan ini sudah diproses sebelumnya.',
                'order' => $result['order'],
            ], 409);
        }

        return response()->json([
            'message' => "Pesanan {$result['order']->order_code} diterima & masuk ke KDS ({$result['sale']->invoice_number}).",
            'order' => $result['order'],
            'sale' => $result['sale'],
        ]);
    }

    public function rejectOrder(Request $request, SelfOrder $selfOrder)
    {
        $validated = $request->validate([
            'reason' => 'nullable|string|max:255',
        ]);

        $result = DB::transaction(function () use ($request, $selfOrder, $validated) {
            $order = SelfOrder::where('id', $selfOrder->id)->lockForUpdate()->firstOrFail();
            if ($order->status !== 'pending') {
                return ['conflict' => true, 'order' => $order];
            }

            $order->update([
                'status' => 'rejected',
                'reject_reason' => trim((string) ($validated['reason'] ?? 'Ditolak oleh kasir')),
                'processed_by' => $request->user()?->id,
                'processed_at' => now(),
            ]);

            return ['conflict' => false, 'order' => $order->fresh(['items', 'table:id,name'])];
        });

        if ($result['conflict']) {
            return response()->json([
                'message' => 'Pesanan ini sudah diproses sebelumnya.',
                'order' => $result['order'],
            ], 409);
        }

        return response()->json([
            'message' => "Pesanan {$result['order']->order_code} ditolak.",
            'order' => $result['order'],
        ]);
    }
}
