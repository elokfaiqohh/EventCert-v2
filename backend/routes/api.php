<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Import semua Controller Anda
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\TemplateController;
use App\Http\Controllers\Api\PesertaController;
use App\Http\Controllers\Api\RekapSertifikatController;
use App\Http\Controllers\Api\RekapPesertaController;

/*
|--------------------------------------------------------------------------
| Rute Autentikasi (Publik)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login']);
    Route::post('register', [AuthController::class, 'register']);
});

/*
|--------------------------------------------------------------------------
| Rute Pendaftaran (Publik)
|--------------------------------------------------------------------------
*/
// Endpoint ini untuk form pendaftaran webinar (tidak perlu login)
Route::post('peserta/daftar', [PesertaController::class, 'store']);

Route::apiResource('events', EventController::class);
/*
|--------------------------------------------------------------------------
| Rute Terproteksi (Wajib Login dengan JWT)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {

    // Rute Auth (logout, me, refresh)
    Route::prefix('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
        Route::post('refresh', [AuthController::class, 'refresh']);
    });

    // Rute Resource CRUD
    Route::apiResource('events', EventController::class);
    Route::apiResource('templates', TemplateController::class);
    Route::apiResource('rekap-sertifikat', RekapSertifikatController::class);
    Route::apiResource('rekap-peserta', RekapPesertaController::class);

    // Rute Peserta (khusus admin/user yg login, kecuali 'store' yg sudah publik)
    Route::apiResource('peserta', PesertaController::class)->except(['store']);
});
