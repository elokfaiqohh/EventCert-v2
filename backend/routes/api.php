<?php

use App\Http\Controllers\Api\V1\AttendanceController;
use App\Http\Controllers\Api\V1\AuthController as V1AuthController;
use App\Http\Controllers\Api\V1\CertificateController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\EventsController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\ParticipantsController;
use App\Http\Controllers\Api\V1\PublicCertificateController;
use App\Http\Controllers\Api\V1\PublicEventController;
use App\Http\Controllers\Api\V1\PublicRegistrationController;
use App\Http\Controllers\Api\V1\WorkspaceController;
use Illuminate\Support\Facades\Route;

// Import semua Controller Anda
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\TemplateController;
use App\Http\Controllers\Api\PesertaController;
use App\Http\Controllers\Api\RekapSertifikatController;
use App\Http\Controllers\Api\RekapPesertaController;

Route::prefix('v1')->group(function (): void {
    Route::get('health', HealthController::class)->name('api.v1.health');

    Route::prefix('auth')->group(function (): void {
        Route::post('login', [V1AuthController::class, 'login'])
            ->middleware('throttle:auth')
            ->name('api.v1.auth.login');
        Route::middleware('auth:sanctum')->group(function (): void {
            Route::get('me', [V1AuthController::class, 'me'])->name('api.v1.auth.me');
            Route::post('logout', [V1AuthController::class, 'logout'])->name('api.v1.auth.logout');
        });
    });

    Route::prefix('public')->group(function (): void {
        Route::get('events', [PublicEventController::class, 'index'])
            ->middleware('throttle:public-browse')
            ->name('api.v1.public.events.index');
        Route::get('events/{slug}', [PublicEventController::class, 'show'])
            ->middleware('throttle:public-browse')
            ->name('api.v1.public.events.show');
        Route::post('events/{slug}/registrations', [PublicRegistrationController::class, 'store'])
            ->middleware('throttle:public-registration')
            ->name('api.v1.public.registrations.store');
        Route::get('registrations/{registrationCode}', [PublicRegistrationController::class, 'show'])
            ->middleware('throttle:public-lookup')
            ->name('api.v1.public.registrations.show');
        Route::get('certificates/verify', [PublicCertificateController::class, 'show'])
            ->middleware('throttle:public-verification')
            ->name('api.v1.public.certificates.verify');
    });

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('organizations', [WorkspaceController::class, 'index'])->name('api.v1.organizations.index');

        Route::prefix('organizations/{organization}')->middleware('org.member')->group(function (): void {
            Route::get('events', [EventsController::class, 'index'])->name('api.v1.events.index');
            Route::get('events/{event}', [EventsController::class, 'show'])->name('api.v1.events.show');
            Route::middleware('org.role:org_admin,organizer')->group(function (): void {
                Route::post('events', [EventsController::class, 'store'])->name('api.v1.events.store');
                Route::patch('events/{event}', [EventsController::class, 'update'])->name('api.v1.events.update');
                Route::delete('events/{event}', [EventsController::class, 'destroy'])->name('api.v1.events.destroy');
            });

            Route::get('participants', [ParticipantsController::class, 'index'])->name('api.v1.participants.index');
            Route::get('dashboard', [DashboardController::class, 'show'])->name('api.v1.dashboard.show');

            Route::get('events/{event}/attendance', [AttendanceController::class, 'index'])
                ->middleware('throttle:attendance')
                ->name('api.v1.attendance.index');
            Route::post('events/{event}/attendance/check-in', [AttendanceController::class, 'checkIn'])
                ->middleware('throttle:attendance')
                ->name('api.v1.attendance.check-in');
            Route::post('events/{event}/attendance/manual-check-in', [AttendanceController::class, 'manual'])
                ->middleware('throttle:attendance')
                ->name('api.v1.attendance.manual');
            Route::get('registrations/{registration}/check-in-credential', [AttendanceController::class, 'credential'])
                ->middleware('throttle:attendance')
                ->name('api.v1.attendance.credential');

            Route::get('certificates', [CertificateController::class, 'index'])
                ->middleware('throttle:certificate')
                ->name('api.v1.certificates.index');
            Route::get('certificates/eligibility', [CertificateController::class, 'eligibility'])
                ->name('api.v1.certificates.eligibility');
            Route::get('certificates/{certificate}', [CertificateController::class, 'show'])
                ->name('api.v1.certificates.show');
            Route::get('certificates/{certificate}/pdf', [CertificateController::class, 'pdf'])
                ->middleware('throttle:certificate')
                ->name('api.v1.certificates.pdf');
            Route::middleware('org.role:org_admin,organizer')->group(function (): void {
                Route::post('registrations/{registration}/certificate', [CertificateController::class, 'issue'])
                    ->name('api.v1.certificates.issue');
                Route::post('certificates/{certificate}/revoke', [CertificateController::class, 'revoke'])
                    ->name('api.v1.certificates.revoke');
            });
        });
    });
});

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

