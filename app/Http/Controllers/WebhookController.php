<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\SaasSetting;
use App\Models\Subscription;
use App\Services\SubscriptionActivationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WebhookController extends Controller
{
    public function midtrans(Request $request, SubscriptionActivationService $activationService)
    {
        $serverKey = SaasSetting::getVal("midtrans_server_key", env("MIDTRANS_SERVER_KEY"));
        $expectedSignature = hash("sha512", $request->order_id . $request->status_code . $request->gross_amount . $serverKey);

        if (!$request->signature_key || !hash_equals($expectedSignature, (string) $request->signature_key)) {
            return response()->json(["message" => "Invalid signature"], 403);
        }

        $invoice = Invoice::on("mysql")->where("invoice_number", $request->order_id)->first();
        if (!$invoice) {
            return response()->json(["message" => "Invoice not found"], 404);
        }

        // Validate gross_amount matches invoice amount (prevent amount tampering)
        if (abs((float) $request->gross_amount - (float) $invoice->amount) > 1.0) {
            return response()->json(["message" => "Amount mismatch"], 400);
        }

        // Idempotency guard: already paid
        if ($invoice->status === "paid") {
            return response()->json(["message" => "Already processed"]);
        }

        $txStatus = $request->transaction_status;

        if ($txStatus === "capture" || $txStatus === "settlement") {
            if ($invoice->subscription_id) {
                $activationService->activate($invoice->subscription_id, "midtrans");
            } else {
                $invoice->update(["status" => "paid", "paid_at" => now()]);
            }
        } elseif (in_array($txStatus, ["cancel", "deny", "expire"])) {
            DB::connection("mysql")->transaction(function () use ($invoice) {
                $locked = Invoice::on("mysql")->where("id", $invoice->id)->lockForUpdate()->first();
                if ($locked && $locked->status !== "paid") {
                    $locked->update(["status" => "failed"]);
                    if ($locked->subscription_id) {
                        Subscription::on("mysql")
                            ->where("id", $locked->subscription_id)
                            ->where("status", "pending")
                            ->update(["status" => "cancelled"]);
                    }
                }
            });
        }

        return response()->json(["message" => "OK"]);
    }
}
