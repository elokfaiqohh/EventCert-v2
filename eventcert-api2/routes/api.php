<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\PenggunaController;
use App\Http\Controllers\RekapPesertaController;
use App\Http\Controllers\RekapSertifikatController;
use App\Http\Controllers\TemplateController;
use App\Http\Controllers\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:api');





Route::middleware(['auth:api'])->group(function () {
});

Route::middleware(['auth:api', 'role:admin'])->group(function () {
});





Route::apiResource('/penggunas', PenggunaController::class)->only(['index', 'show']);
Route::apiResource('/pesertas', PenggunaController::class)->only(['index', 'show']);
Route::apiResource('/events', EventController::class)->only(['index', 'show']);
Route::apiResource('/templates', TemplateController::class)->only(['index', 'show']);
Route::apiResource('/rekap_pesertas', RekapPesertaController::class)->only(['index', 'show']);
Route::apiResource('/rekap_sertifikats', RekapSertifikatController::class)->only(['index', 'show']);


Route::apiResource('/penggunas', PenggunaController::class)->only(['store', 'update', 'destroy']);
Route::apiResource('/pesertas', PenggunaController::class)->only(['store', 'update', 'destroy']);
Route::apiResource('/events', EventController::class)->only(['store', 'update', 'destroy']);
Route::apiResource('/templates', TemplateController::class)->only(['store', 'update', 'destroy']);
Route::apiResource('/rekap_pesertas', RekapPesertaController::class)->only(['store', 'update', 'destroy']);
Route::apiResource('/rekap_sertifikats', RekapSertifikatController::class)->only(['store', 'update', 'destroy']);





Route::middleware(['auth:api', 'role:admin'])->group(function () {
});
