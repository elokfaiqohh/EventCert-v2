<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\V2\ApiException;
use App\Http\Requests\V1\StorePublicRegistrationRequest;
use App\Models\V2\Event;
use App\Services\V2\PublicRegistrationService;
use Illuminate\Http\JsonResponse;

class PublicRegistrationController
{
    public function store(string $slug, StorePublicRegistrationRequest $request, PublicRegistrationService $service): JsonResponse
    {
        $event = Event::query()->where('slug', $slug)->orderBy('id')->first();

        if ($event === null) {
            throw new ApiException('Event tidak ditemukan.', 404, 'event_not_found');
        }

        $receipt = $service->register($event, $request->validated());

        return response()->json(['data' => $receipt], 201);
    }

    public function show(string $registrationCode, PublicRegistrationService $service): JsonResponse
    {
        $receipt = $service->receiptByCode($registrationCode);

        if ($receipt === null) {
            throw new ApiException('Data pendaftaran tidak ditemukan.', 404, 'registration_not_found');
        }

        return response()->json(['data' => $receipt]);
    }
}
