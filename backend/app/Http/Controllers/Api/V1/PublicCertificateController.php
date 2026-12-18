<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\V2\CertificateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCertificateController
{
    public function show(Request $request, CertificateService $service): JsonResponse
    {
        $code = trim((string) $request->query('code', ''));

        return response()->json(['data' => $service->verify($code)]);
    }
}
