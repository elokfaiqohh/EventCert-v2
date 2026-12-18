<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::connection()->select('select 1');

            return response()->json([
                'status' => 'ok',
                'application' => 'EventCert API',
                'database' => 'connected',
            ]);
        } catch (Throwable) {
            return response()->json([
                'status' => 'degraded',
                'application' => 'EventCert API',
                'database' => 'unavailable',
            ], 503);
        }
    }
}
