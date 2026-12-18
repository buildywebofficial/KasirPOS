<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Plan;
use App\Models\SaasAdmin;
use App\Models\SaasCoupon;
use App\Models\SaasSetting;
use App\Models\Subscription;
use App\Notifications\NewPaymentProofNotification;
use App\Services\SubscriptionActivationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class BillingController extends Controller
{
    public function index()
    {
        $tenant = tenant();
        $currentSubscription = $tenant->activeSubscription()->with("plan")->first();
        $pendingSubscription = $tenant->subscriptions()->where("status", "pending")->with("plan")->latest()->first();
        $invoices = $tenant->invoices()->latest()->get();
        $availablePlans = Plan::where("is_active", true)->orderBy("price_monthly")->get();

        return Inertia::render("Billing/Index", [
            "currentSubscription" => $currentSubscription,
            "pendingSubscription" => $pendingSubscription,
            "invoices" => $invoices,
            "availablePlans" => $availablePlans,
            "midtransClientKey" => SaasSetting::getVal("midtrans_client_key"),
            "midtransEnvironment" => SaasSetting::getVal("midtrans_environment", "sandbox"),
            "bankTransferDetails" => SaasSetting::getVal("bank_transfer_details", "Bank Mandiri: 1430027780921 (a/n KIKY RESTU NOVIANSYA)\nGoPay: 083161337565 (a/n Kiky Restu Noviansyah)\nBCA Digital / BluBCA: 007133003207 (a/n Kiky Restu Noviansyah)"),
        ]);
    }

    public function upgrade(Request $request, SubscriptionActivationService $activationService)
    {
        $validated = $request->validate([
            "plan_id" => "required|exists:mysql.plans,id",
            "billing_cycle" => "required|in:monthly,yearly",
            "coupon_code" => "nullable|string|max:50",
        ]);

        $tenant = tenant();
        $plan = Plan::on("mysql")->where("is_active", true)->findOrFail($validated["plan_id"]);
        $isYearly = $validated["billing_cycle"] === "yearly";
        $baseAmount = (float) ($isYearly ? $plan->price_yearly : $plan->price_monthly);

        // Validate optional SaaS coupon
        $couponCode = null;
        $discountAmount = 0.0;
        if (!empty($validated["coupon_code"])) {
            $code = strtoupper(trim($validated["coupon_code"]));
            $coupon = SaasCoupon::on("mysql")->where("code", $code)->first();
            if (!$coupon || !$coupon->isValidFor($plan->id, $baseAmount)) {
                return redirect()->back()->with("error", "Kode kupon tidak valid, sudah kadaluarsa, atau tidak berlaku untuk paket ini.");
            }
            $discountAmount = $coupon->calculateDiscount($baseAmount);
            $couponCode = $coupon->code;
        }

        $finalAmount = max(0, $baseAmount - $discountAmount);
        $durationMonths = $isYearly ? 12 : 1;
        $midtransEnabled = SaasSetting::getVal("midtrans_enabled", "0") === "1";

        try {
            $created = DB::connection("mysql")->transaction(function () use ($tenant, $plan, $isYearly, $durationMonths, $finalAmount, $couponCode, $discountAmount) {
                // Auto-cancel any previous stale pending subscriptions & unpaid invoices for this tenant
                $oldPendingIds = Subscription::on("mysql")
                    ->where("tenant_id", $tenant->id)
                    ->where("status", "pending")
                    ->lockForUpdate()
                    ->pluck("id");

                if ($oldPendingIds->isNotEmpty()) {
                    Subscription::on("mysql")->whereIn("id", $oldPendingIds)->update(["status" => "cancelled"]);
                    Invoice::on("mysql")
                        ->whereIn("subscription_id", $oldPendingIds)
                        ->whereIn("status", ["unpaid", "pending"])
                        ->update(["status" => "cancelled"]);
                }

                $subscription = Subscription::on("mysql")->create([
                    "tenant_id" => $tenant->id,
                    "plan_id" => $plan->id,
                    "status" => "pending",
                    "is_yearly" => $isYearly,
                    "started_at" => now(),
                    "expires_at" => now()->addMonths($durationMonths),
                ]);

                $orderId = "INV-" . strtoupper(uniqid());
                $invoice = Invoice::on("mysql")->create([
                    "tenant_id" => $tenant->id,
                    "subscription_id" => $subscription->id,
                    "invoice_number" => $orderId,
                    "amount" => $finalAmount,
                    "coupon_code" => $couponCode,
                    "discount_amount" => $discountAmount,
                    "status" => "unpaid",
                    "paid_at" => null,
                    "due_date" => now()->addDays(3),
                ]);

                return compact("subscription", "invoice", "orderId");
            });
        } catch (\Throwable $e) {
            return redirect()->back()->with("error", "Gagal membuat permintaan langganan: " . $e->getMessage());
        }

        /** @var Subscription $subscription */
        $subscription = $created["subscription"];
        /** @var Invoice $invoice */
        $invoice = $created["invoice"];
        $orderId = $created["orderId"];

        // Free plan or 100% coupon discount -> activate immediately
        if ($finalAmount <= 0) {
            $activationService->activate($subscription->id, $couponCode ? "coupon:{$couponCode}" : "free");
            return redirect()->route("billing.index")
                ->with("success", "Paket {$plan->name} berhasil langsung diaktifkan!");
        }

        if (!$midtransEnabled) {
            return redirect()->route("billing.index")
                ->with("success", "Permintaan upgrade paket berhasil diajukan. Silakan lakukan transfer dan unggah bukti pembayaran.")
                ->with("pendingInvoice", $invoice);
        }

        // Midtrans Snap Token flow (clean rollback if Snap fails)
        $isProduction = SaasSetting::getVal("midtrans_environment", "sandbox") === "production";
        $serverKey = SaasSetting::getVal("midtrans_server_key", env("MIDTRANS_SERVER_KEY"));

        \Midtrans\Config::$serverKey = $serverKey;
        \Midtrans\Config::$isProduction = $isProduction;
        \Midtrans\Config::$isSanitized = true;
        \Midtrans\Config::$is3ds = true;

        $params = [
            "transaction_details" => [
                "order_id" => $orderId,
                "gross_amount" => (int) round($finalAmount),
            ],
            "customer_details" => [
                "first_name" => auth()->user()->name,
                "email" => auth()->user()->email,
            ],
            "item_details" => [
                [
                    "id" => $plan->id,
                    "price" => (int) round($finalAmount),
                    "quantity" => 1,
                    "name" => "Langganan " . $plan->name . " (" . ($isYearly ? "Tahunan" : "Bulanan") . ")",
                ],
            ],
        ];

        try {
            $snapToken = \Midtrans\Snap::getSnapToken($params);
            return redirect()->back()->with("snapToken", $snapToken);
        } catch (\Throwable $e) {
            // Rollback orphan pending subscription & unpaid invoice
            $subscription->update(["status" => "cancelled"]);
            $invoice->update(["status" => "failed"]);
            return redirect()->back()->with("error", "Gagal memproses pembayaran Midtrans: " . $e->getMessage());
        }
    }

    public function uploadPaymentProof(Request $request, Invoice $invoice)
    {
        $request->validate([
            "payment_proof" => "required|file|mimes:jpg,jpeg,png,pdf|max:2048",
        ]);

        $tenant = tenant();
        if ($invoice->tenant_id !== $tenant->id) {
            abort(403);
        }

        if (!in_array($invoice->status, ["unpaid", "pending"])) {
            return redirect()->back()->with("error", "Invoice ini sudah tidak dapat diunggah bukti pembayarannya.");
        }

        if ($request->hasFile("payment_proof")) {
            $path = $request->file("payment_proof")->store("payment_proofs", "global_public");
            $invoice->update([
                "payment_proof" => $path,
                "status" => "pending",
            ]);

            $admins = SaasAdmin::all();
            if ($admins->count() > 0) {
                Notification::send($admins, new NewPaymentProofNotification($invoice, $tenant->name));
            }
        }

        return redirect()->back()->with("success", "Bukti pembayaran berhasil diunggah. Menunggu konfirmasi admin.");
    }
}
