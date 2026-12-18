<?php

namespace App\Providers;

use App\Models\V2\Organization;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Route::bind('organization', function (string $value): Organization {
            return Organization::query()->where('slug', $value)->firstOrFail();
        });

        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(8)->by($request->ip()));
        RateLimiter::for('public-browse', fn (Request $request) => Limit::perMinute(60)->by($request->ip()));
        RateLimiter::for('public-registration', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));
        RateLimiter::for('public-lookup', fn (Request $request) => Limit::perMinute(30)->by($request->ip()));
        RateLimiter::for('public-verification', fn (Request $request) => Limit::perMinute(30)->by($request->ip()));
        RateLimiter::for('attendance', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('certificate', fn (Request $request) => Limit::perMinute(60)->by($request->user()?->id ?: $request->ip()));
    }
}
