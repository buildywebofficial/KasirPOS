<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\SaasAuditLog;
use App\Models\SaasCoupon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CouponController extends Controller
{
    public function index()
    {
        return Inertia::render("SaasAdmin/Coupons/Index", [
            "coupons" => SaasCoupon::latest()->get(),
            "plans" => Plan::orderBy("price_monthly")->get(["id", "name"]),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            "code" => "required|string|max:50|unique:saas_coupons,code",
            "name" => "required|string|max:255",
            "type" => "required|in:percent,fixed",
            "value" => "required|numeric|min:0",
            "max_uses" => "nullable|integer|min:1",
            "min_amount" => "nullable|numeric|min:0",
            "applicable_plan_ids" => "nullable|array",
            "starts_at" => "nullable|date",
            "expires_at" => "nullable|date|after_or_equal:starts_at",
            "is_active" => "boolean",
        ]);

        $validated["code"] = strtoupper(trim($validated["code"]));
        $validated["min_amount"] = $validated["min_amount"] ?? 0;

        $coupon = SaasCoupon::create($validated);

        SaasAuditLog::record("coupon.create", "Membuat kupon promo {$coupon->code} ({$coupon->name})", "coupon", (string) $coupon->id);

        return redirect()->back()->with("success", "Kupon {$coupon->code} berhasil dibuat.");
    }

    public function update(Request $request, SaasCoupon $coupon)
    {
        $validated = $request->validate([
            "code" => "required|string|max:50|unique:saas_coupons,code," . $coupon->id,
            "name" => "required|string|max:255",
            "type" => "required|in:percent,fixed",
            "value" => "required|numeric|min:0",
            "max_uses" => "nullable|integer|min:1",
            "min_amount" => "nullable|numeric|min:0",
            "applicable_plan_ids" => "nullable|array",
            "starts_at" => "nullable|date",
            "expires_at" => "nullable|date",
            "is_active" => "boolean",
        ]);

        $validated["code"] = strtoupper(trim($validated["code"]));
        $validated["min_amount"] = $validated["min_amount"] ?? 0;

        $coupon->update($validated);

        SaasAuditLog::record("coupon.update", "Memperbarui kupon promo {$coupon->code}", "coupon", (string) $coupon->id);

        return redirect()->back()->with("success", "Kupon {$coupon->code} berhasil diperbarui.");
    }

    public function toggle(SaasCoupon $coupon)
    {
        $coupon->update(["is_active" => !$coupon->is_active]);
        $status = $coupon->is_active ? "diaktifkan" : "dinonaktifkan";
        SaasAuditLog::record("coupon.toggle", "Kupon {$coupon->code} {$status}", "coupon", (string) $coupon->id);

        return redirect()->back()->with("success", "Kupon {$coupon->code} {$status}.");
    }

    public function destroy(SaasCoupon $coupon)
    {
        $code = $coupon->code;
        $coupon->delete();
        SaasAuditLog::record("coupon.delete", "Menghapus kupon promo {$code}", "coupon", (string) $coupon->id);

        return redirect()->back()->with("success", "Kupon {$code} dihapus.");
    }
}
