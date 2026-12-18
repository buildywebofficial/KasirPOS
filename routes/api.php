<?php

use Illuminate\Support\Facades\Route;
use App\Http\Middleware\CheckTenantActive;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PosApiController;
use App\Http\Controllers\Api\SyncApiController;
use App\Http\Controllers\Api\ManageApiController;
use App\Http\Controllers\Api\UserApiController;
use App\Http\Controllers\Api\RoleApiController;

// Public login route (rate-limited + blocked if tenant suspended)
Route::post("/login", [AuthController::class, "login"])
    ->middleware(["throttle:10,1", CheckTenantActive::class]);

// Protected routes (Sanctum + Active Tenant Guard)
Route::middleware(["auth:sanctum", CheckTenantActive::class])->group(function () {
    Route::get("/user", [AuthController::class, "me"]);
    Route::post("/logout", [AuthController::class, "logout"]);

    // Katalog read-only untuk kasir (wajib punya akses POS / langganan aktif)
    Route::middleware(["saas.feature:pos"])->group(function () {
        Route::get("/products", [PosApiController::class, "getProducts"]);
        Route::get("/categories", [PosApiController::class, "getCategories"]);
        Route::get("/manage/categories", [PosApiController::class, "getCategories"]);
        Route::get("/customers", [PosApiController::class, "getCustomers"]);
        Route::get("/manage/suppliers", [PosApiController::class, "getSuppliers"]);
        Route::get("/tables", [PosApiController::class, "getTables"]);
        Route::get("/vouchers", [PosApiController::class, "getVouchers"]);

        // Penjualan & offline sync
        Route::post("/transactions", [PosApiController::class, "storeTransaction"])->middleware("permission:pos");
        Route::post("/sync/push", [SyncApiController::class, "push"])->middleware("permission:pos");
    });

    // Kategori CRUD (wajib izin categories.manage + fitur inventory)
    Route::middleware(["permission:categories.manage", "saas.feature:inventory"])->group(function () {
        Route::post("/manage/categories", [ManageApiController::class, "storeCategory"]);
        Route::put("/manage/categories/{id}", [ManageApiController::class, "updateCategory"]);
        Route::delete("/manage/categories/{id}", [ManageApiController::class, "destroyCategory"]);
    });

    // Pelanggan CRUD (wajib izin customers.manage + fitur customers)
    Route::middleware(["permission:customers.manage", "saas.feature:customers"])->group(function () {
        Route::post("/manage/customers", [ManageApiController::class, "storeCustomer"]);
        Route::put("/manage/customers/{id}", [ManageApiController::class, "updateCustomer"]);
        Route::delete("/manage/customers/{id}", [ManageApiController::class, "destroyCustomer"]);
    });

    // Supplier CRUD (wajib izin suppliers.manage + fitur suppliers)
    Route::middleware(["permission:suppliers.manage", "saas.feature:suppliers"])->group(function () {
        Route::post("/manage/suppliers", [ManageApiController::class, "storeSupplier"]);
        Route::put("/manage/suppliers/{id}", [ManageApiController::class, "updateSupplier"]);
        Route::delete("/manage/suppliers/{id}", [ManageApiController::class, "destroySupplier"]);
    });

    // Produk CRUD (wajib izin products.manage + fitur inventory)
    Route::middleware(["permission:products.manage", "saas.feature:inventory"])->group(function () {
        Route::post("/manage/products", [ManageApiController::class, "storeProduct"]);
        Route::put("/manage/products/{id}", [ManageApiController::class, "updateProduct"]);
        Route::delete("/manage/products/{id}", [ManageApiController::class, "destroyProduct"]);
    });

    // Penyesuaian stok (wajib izin warehouses.manage + fitur stock-opnames)
    Route::post("/manage/stocks/adjust", [ManageApiController::class, "adjustStock"])
        ->middleware(["permission:warehouses.manage", "saas.feature:stock-opnames"]);

    // Pengaturan toko & metode bayar (wajib izin settings.manage)
    Route::middleware(["permission:settings.manage", "saas.feature:settings"])->group(function () {
        Route::post("/settings", [ManageApiController::class, "storeSettings"]);
        Route::post("/settings/payment-methods", [ManageApiController::class, "storePaymentMethod"]);
        Route::post("/settings/payment-methods/{id}/toggle-active", [ManageApiController::class, "togglePaymentMethod"]);
        Route::delete("/settings/payment-methods/{id}", [ManageApiController::class, "destroyPaymentMethod"]);
    });

    // Roles read-only untuk resolve izin di app
    Route::get("/manage/roles", [RoleApiController::class, "index"]);

    // Staff/karyawan CRUD
    Route::middleware(["permission:users.manage", "saas.feature:user-management"])->group(function () {
        Route::get("/manage/users", [UserApiController::class, "index"]);
        Route::post("/manage/users", [UserApiController::class, "store"]);
        Route::put("/manage/users/{user}", [UserApiController::class, "update"]);
        Route::patch("/manage/users/{user}/toggle-active", [UserApiController::class, "toggleActive"]);
        Route::delete("/manage/users/{user}", [UserApiController::class, "destroy"]);
    });
});
