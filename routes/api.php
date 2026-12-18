<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PosApiController;
use App\Http\Controllers\Api\SyncApiController;
use App\Http\Controllers\Api\ManageApiController;
use App\Http\Controllers\Api\UserApiController;
use App\Http\Controllers\Api\RoleApiController;

// Public routes (throttle: lindungi dari brute-force login)
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Protected routes (Butuh Token)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // ---- Katalog: tarik (pull) ke device. Terbuka buat semua user login (kasir
    //      butuh produk/kategori/pelanggan/meja buat jualan). ----
    Route::get('/products', [PosApiController::class, 'getProducts']);
    Route::get('/categories', [PosApiController::class, 'getCategories']);
    Route::get('/manage/categories', [PosApiController::class, 'getCategories']);
    Route::get('/customers', [PosApiController::class, 'getCustomers']);
    Route::get('/manage/suppliers', [PosApiController::class, 'getSuppliers']);
    Route::get('/tables', [PosApiController::class, 'getTables']);
    Route::get('/vouchers', [PosApiController::class, 'getVouchers']);

    // ---- Penjualan ----
    Route::post('/transactions', [PosApiController::class, 'storeTransaction']); // 1 transaksi (online langsung)
    Route::post('/sync/push', [SyncApiController::class, 'push']);                // batch offline (idempotent per uuid)

    // ---- Katalog: setor (write-back) dari outbox app. Terbuka buat semua user login
    //      (app RBAC-gate di layar; gating izin di sini bakal 403->dead-letter). ----
    Route::post('/manage/categories', [ManageApiController::class, 'storeCategory']);
    Route::put('/manage/categories/{id}', [ManageApiController::class, 'updateCategory']);
    Route::delete('/manage/categories/{id}', [ManageApiController::class, 'destroyCategory']);

    Route::post('/manage/customers', [ManageApiController::class, 'storeCustomer']);
    Route::put('/manage/customers/{id}', [ManageApiController::class, 'updateCustomer']);
    Route::delete('/manage/customers/{id}', [ManageApiController::class, 'destroyCustomer']);

    Route::post('/manage/suppliers', [ManageApiController::class, 'storeSupplier']);
    Route::put('/manage/suppliers/{id}', [ManageApiController::class, 'updateSupplier']);
    Route::delete('/manage/suppliers/{id}', [ManageApiController::class, 'destroySupplier']);

    Route::post('/manage/products', [ManageApiController::class, 'storeProduct']);
    Route::put('/manage/products/{id}', [ManageApiController::class, 'updateProduct']);
    Route::delete('/manage/products/{id}', [ManageApiController::class, 'destroyProduct']);

    Route::post('/manage/stocks/adjust', [ManageApiController::class, 'adjustStock']);

    Route::post('/settings', [ManageApiController::class, 'storeSettings']);
    Route::post('/settings/payment-methods', [ManageApiController::class, 'storePaymentMethod']);
    Route::post('/settings/payment-methods/{id}/toggle-active', [ManageApiController::class, 'togglePaymentMethod']);
    Route::delete('/settings/payment-methods/{id}', [ManageApiController::class, 'destroyPaymentMethod']);

    // Peran: dibutuhin buat resolve izin (termasuk login kasir offline) -> semua user login boleh baca.
    Route::get('/manage/roles', [RoleApiController::class, 'index']);

    // Staff/karyawan CRUD - hanya yang punya izin users.manage (atau admin).
    Route::middleware('permission:users.manage')->group(function () {
        Route::get('/manage/users', [UserApiController::class, 'index']);
        Route::post('/manage/users', [UserApiController::class, 'store']);
        Route::put('/manage/users/{user}', [UserApiController::class, 'update']);
        Route::patch('/manage/users/{user}/toggle-active', [UserApiController::class, 'toggleActive']);
        Route::delete('/manage/users/{user}', [UserApiController::class, 'destroy']);
    });
});
