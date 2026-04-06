<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CrmSyncController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// ---------- Public auth routes ----------
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login',    [AuthController::class, 'login']);
});

// ---------- Protected auth routes ----------
Route::prefix('auth')->middleware('auth:api')->group(function () {
    Route::post('/logout',  [AuthController::class, 'logout']);
    Route::post('/refresh', [AuthController::class, 'refresh']);
    Route::get('/me',       [AuthController::class, 'me']);
});

// ---------- Internal webhook (C# → Laravel) ----------
// Protected by X-Internal-Secret header, NOT a JWT route
Route::middleware('internal.secret')->group(function () {
    Route::post('/internal/order-completed', [CrmSyncController::class, 'orderCompleted']);
});
