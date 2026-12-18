<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\V1\RevokeCertificateRequest;
use App\Models\V2\Organization;
use App\Services\V2\CertificateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CertificateController
{
    public function index(Organization $organization, Request $request, CertificateService $service): JsonResponse
    {
        return response()->json([
            'data' => $service->list($organization, $request->query('search')),
        ]);
    }

    public function eligibility(Organization $organization, CertificateService $service): JsonResponse
    {
        return response()->json([
            'data' => $service->eligibility($organization),
        ]);
    }

    public function show(Organization $organization, string $certificate, CertificateService $service): JsonResponse
    {
        return response()->json([
            'data' => $service->get($organization, (int) $certificate),
        ]);
    }

    public function issue(Organization $organization, string $registration, Request $request, CertificateService $service): JsonResponse
    {
        return response()->json([
            'data' => $service->issue($organization, (int) $registration, $request->user()),
        ]);
    }

    public function revoke(Organization $organization, string $certificate, RevokeCertificateRequest $request, CertificateService $service): JsonResponse
    {
        return response()->json([
            'data' => $service->revoke(
                $organization,
                (int) $certificate,
                (string) $request->validated('reason'),
                $request->user()
            ),
        ]);
    }

    public function pdf(Organization $organization, string $certificate, CertificateService $service)
    {
        $binary = $service->pdf($organization, (int) $certificate);
        $payload = $service->get($organization, (int) $certificate);

        return response($binary, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="certificate-'.$payload['certificateNumber'].'.pdf"',
            'Content-Length' => (string) strlen($binary),
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
