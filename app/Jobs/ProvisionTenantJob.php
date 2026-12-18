<?php

namespace App\Jobs;

use App\Models\Plan;
use App\Models\Role;
use App\Models\SaasAuditLog;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class ProvisionTenantJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;
    public int $timeout = 120;

    public function __construct(
        public string $provisioningId,
        public string $storeName,
        public string $subdomain,
        public string $email,
        public string $hashedPassword
    ) {}

    public static function cacheKey(string $id): string
    {
        return "saas:provision:{$id}";
    }

    public static function initialState(string $storeName, string $subdomain): array
    {
        return [
            "status" => "processing",
            "store_name" => $storeName,
            "subdomain" => $subdomain,
            "percent" => 10,
            "current_step" => 1,
            "steps" => [
                ["id" => 1, "label" => "Membuat database toko...", "status" => "active"],
                ["id" => 2, "label" => "Menyiapkan akun owner & kasir...", "status" => "pending"],
                ["id" => 3, "label" => "Mengkonfigurasi paket & kuota...", "status" => "pending"],
                ["id" => 4, "label" => "Menerapkan SSL subdomain...", "status" => "pending"],
                ["id" => 5, "label" => "Selesai! Menyiapkan halaman login...", "status" => "pending"],
            ],
            "error" => null,
            "result" => null,
        ];
    }

    private function updateStep(int $activeStep, int $percent): void
    {
        $state = Cache::get(self::cacheKey($this->provisioningId), self::initialState($this->storeName, $this->subdomain));
        $state["current_step"] = $activeStep;
        $state["percent"] = $percent;
        foreach ($state["steps"] as &$s) {
            if ($s["id"] < $activeStep) {
                $s["status"] = "done";
            } elseif ($s["id"] === $activeStep) {
                $s["status"] = "active";
            } else {
                $s["status"] = "pending";
            }
        }
        Cache::put(self::cacheKey($this->provisioningId), $state, now()->addMinutes(30));
    }

    private function markFailed(int $failedStep, string $message): void
    {
        $state = Cache::get(self::cacheKey($this->provisioningId), self::initialState($this->storeName, $this->subdomain));
        $state["status"] = "failed";
        $state["error"] = $message;
        foreach ($state["steps"] as &$s) {
            if ($s["id"] === $failedStep) {
                $s["status"] = "error";
            }
        }
        Cache::put(self::cacheKey($this->provisioningId), $state, now()->addMinutes(30));
    }

    public function handle(): void
    {
        $currentStep = 1;
        $tenant = null;

        try {
            // Step 1: Create Tenant & isolated database
            $this->updateStep(1, 20);
            $tenant = Tenant::create([
                "id" => $this->subdomain,
                "name" => $this->storeName,
                "email" => $this->email,
                "is_active" => true,
            ]);
            $tenant->domains()->create([
                "domain" => $this->subdomain,
            ]);

            // Step 2: Create Owner & Default Kasir accounts inside tenant DB
            $currentStep = 2;
            $this->updateStep(2, 45);
            $kasirEmail = "kasir@" . $this->subdomain . ".com";
            $kasirPassword = Str::password(12);

            $tenant->run(function () use ($kasirEmail, $kasirPassword) {
                User::create([
                    "name" => "Admin " . $this->storeName,
                    "email" => $this->email,
                    "password" => $this->hashedPassword,
                    "role_id" => Role::where("name", "admin")->first()?->id,
                ]);

                User::create([
                    "name" => "Kasir 1",
                    "email" => $kasirEmail,
                    "password" => Hash::make($kasirPassword),
                    "role_id" => Role::where("name", "kasir")->first()?->id,
                    "is_active" => true,
                ]);
            });

            // Step 3: Assign Free Plan & Quotas + Audit Log
            $currentStep = 3;
            $this->updateStep(3, 70);
            $freePlan = Plan::where("price_monthly", 0)->first();
            if (!$freePlan) {
                $freePlan = Plan::create([
                    "name" => "Free Plan",
                    "description" => "Paket dasar gratis.",
                    "price_monthly" => 0,
                    "price_yearly" => 0,
                    "features" => [
                        "pos", "inventory", "customers", "reports", "settings",
                        "barcodes", "user-management",
                    ],
                    "limits" => ["max_products" => 50, "max_users" => 3, "max_warehouses" => 1],
                    "is_active" => true,
                ]);
            }

            Subscription::create([
                "tenant_id" => $tenant->id,
                "plan_id" => $freePlan->id,
                "status" => "active",
                "is_yearly" => false,
                "started_at" => now(),
                "expires_at" => null,
            ]);

            SaasAuditLog::record(
                "tenant.self_register",
                "Registrasi toko mandiri baru: " . $tenant->name . " (" . $tenant->id . ")",
                "tenant",
                $tenant->id
            );

            // Step 4: Verify/Wait briefly for SSL subdomain readiness (auto-expanded by host ssl-sync timer)
            $currentStep = 4;
            $this->updateStep(4, 88);
            usleep(900000);

            // Step 5: Completed!
            $centralDomain = env("CENTRAL_DOMAIN", "buildypos.store");
            $tenantUrl = "https://" . $this->subdomain . "." . $centralDomain . "/login?welcome=1&store=" . urlencode($this->storeName);

            $state = Cache::get(self::cacheKey($this->provisioningId), self::initialState($this->storeName, $this->subdomain));
            $state["status"] = "completed";
            $state["current_step"] = 5;
            $state["percent"] = 100;
            foreach ($state["steps"] as &$s) {
                $s["status"] = "done";
            }
            $state["result"] = [
                "url" => $tenantUrl,
                "storeName" => $this->storeName,
                "subdomain" => $this->subdomain . "." . $centralDomain,
                "ownerEmail" => $this->email,
                "kasirEmail" => $kasirEmail,
                "kasirPassword" => $kasirPassword,
            ];
            Cache::put(self::cacheKey($this->provisioningId), $state, now()->addMinutes(30));
        } catch (\Throwable $e) {
            if ($tenant) {
                try {
                    $tenant->delete();
                } catch (\Throwable $ignore) {
                }
            }
            $this->markFailed($currentStep, "Gagal menyiapkan toko: " . $e->getMessage());
        }
    }

    public function failed(\Throwable $exception): void
    {
        $this->markFailed(1, "Proses pembuatan toko terhenti: " . $exception->getMessage());
    }
}
