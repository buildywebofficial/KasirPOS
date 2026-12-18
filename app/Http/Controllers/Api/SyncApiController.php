<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\Product;
use App\Models\ProductStock;
use App\Models\Customer;
use App\Models\Table;
use App\Models\Voucher;
use App\Models\Warehouse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Carbon;

class SyncApiController extends Controller
{
    /**
     * Idempotent batch push of offline-created sales.
     *
     * Body:    { transactions: [ { local_id(uuid), total, paid, customer_id,
     *            order_type, table_id, voucher_id, discount_amount,
     *            discount_percent, tax, notes, payment_type, created_at,
     *            items:[{id, variant_id, qty, price, modifiers[], notes}] } ] }
     * Returns: { status, data: { synced_ids: [local_id, ...] } }
     *
     * A local_id lands in synced_ids once its Sale exists server-side - created
     * now OR already present from an earlier push (uuid UNIQUE) - so the app can
     * flip that row to "synced" and stop resending. Each transaction runs in its
     * own DB transaction inside try/catch: one bad row never blocks the batch,
     * and a row that throws is simply omitted so the app retries it later.
     */
    public function push(Request $request)
    {
        $request->validate([
            'transactions' => 'required|array',
        ]);

        $userId = $request->user()->id;
        $shiftId = optional($request->user()->shifts()->where('status', 'open')->first())->id;
        $warehouseId = Warehouse::where('is_default', true)->value('id')
            ?? Warehouse::orderBy('id')->value('id')
            ?? 1;

        $syncedIds = [];

        foreach ($request->input('transactions', []) as $tx) {
            $localId = $tx['local_id'] ?? null;
            if (!$localId) {
                continue; // no idempotency key -> cannot dedupe safely, skip
            }

            // Already pushed? echo it back (don't duplicate the sale).
            if (Sale::where('uuid', $localId)->exists()) {
                $syncedIds[] = $localId;
                continue;
            }

            try {
                DB::transaction(function () use ($tx, $localId, $userId, $shiftId, $warehouseId) {
                    $total = (float) ($tx['total'] ?? 0);
                    $paid = (float) ($tx['paid'] ?? 0);
                    $discountAmount = (float) ($tx['discount_amount'] ?? 0);
                    $discountPercent = (float) ($tx['discount_percent'] ?? 0);
                    $tax = (float) ($tx['tax'] ?? 0);

                    // Null out references that don't exist in this tenant yet
                    // (e.g. offline-created and not-yet-synced) to avoid FK errors.
                    $customerId = !empty($tx['customer_id']) && Customer::whereKey($tx['customer_id'])->exists()
                        ? $tx['customer_id'] : null;
                    $tableId = !empty($tx['table_id']) && Table::whereKey($tx['table_id'])->exists()
                        ? $tx['table_id'] : null;
                    $voucherId = !empty($tx['voucher_id']) && Voucher::whereKey($tx['voucher_id'])->exists()
                        ? $tx['voucher_id'] : null;

                    $createdAt = null;
                    if (!empty($tx['created_at'])) {
                        try { $createdAt = Carbon::parse($tx['created_at']); } catch (\Throwable $e) { $createdAt = null; }
                    }

                    $sale = Sale::create([
                        'invoice_number'   => Sale::generateInvoiceNumber(),
                        'uuid'             => $localId,
                        'customer_id'      => $customerId,
                        'voucher_id'       => $voucherId,
                        'warehouse_id'     => $warehouseId,
                        'user_id'          => $userId,
                        'shift_id'         => $shiftId,
                        'sale_date'        => $createdAt ? $createdAt->toDateString() : now()->toDateString(),
                        'subtotal'         => $total + $discountAmount, // subtotal - discount = total
                        'discount_amount'  => $discountAmount,
                        'discount_percent' => $discountPercent,
                        'tax'              => $tax,
                        'total'            => $total,
                        'paid'             => min($paid, $total),
                        'change_amount'    => max(0, $paid - $total),
                        'profit'           => 0,
                        'payment_type'     => $tx['payment_type'] ?? 'cash',
                        'payment_status'   => $paid >= $total ? 'paid' : ($paid > 0 ? 'partial' : 'unpaid'),
                        'status'           => 'completed',
                        'order_type'       => $tx['order_type'] ?? null,
                        'table_id'         => $tableId,
                        'notes'            => $tx['notes'] ?? null,
                    ]);

                    // Preserve real sale time for reports (Eloquent sets now() by default).
                    if ($createdAt) {
                        $sale->created_at = $createdAt;
                        $sale->save();
                    }

                    $totalProfit = 0;
                    foreach (($tx['items'] ?? []) as $item) {
                        $pid = $item['id'] ?? null;
                        $product = $pid ? Product::find($pid) : null;
                        if (!$product) {
                            continue; // unresolvable product -> skip line, keep the sale
                        }
                        $qty = (float) ($item['qty'] ?? 0);
                        $price = (float) ($item['price'] ?? 0);
                        $cost = (float) ($product->cost_price ?? 0);
                        $lineSubtotal = $price * $qty;
                        $lineProfit = ($price - $cost) * $qty;
                        $totalProfit += $lineProfit;

                        SaleDetail::create([
                            'sale_id'            => $sale->id,
                            'product_id'         => $product->id,
                            'product_variant_id' => $item['variant_id'] ?? null,
                            'quantity'           => $qty,
                            'unit_price'         => $price,
                            'cost_price'         => $cost,
                            'discount'           => 0,
                            'subtotal'           => $lineSubtotal,
                            'profit'             => $lineProfit,
                            'modifiers'          => $item['modifiers'] ?? null,
                            'notes'              => $item['notes'] ?? null,
                        ]);

                        if (!$product->unlimited_stock) {
                            $stock = ProductStock::firstOrCreate(
                                ['product_id' => $product->id, 'product_variant_id' => null, 'warehouse_id' => $warehouseId],
                                ['quantity' => 0]
                            );
                            $stock->decrement('quantity', $qty);
                        }
                    }

                    $sale->update(['profit' => $totalProfit]);
                });

                $syncedIds[] = $localId; // committed OK
            } catch (\Throwable $e) {
                // Leave this local_id OUT of synced_ids -> app keeps it pending & retries.
                Log::warning('sync/push failed for ' . $localId . ': ' . $e->getMessage());
            }
        }

        return response()->json([
            'status' => 'success',
            'data'   => ['synced_ids' => $syncedIds],
        ]);
    }
}
