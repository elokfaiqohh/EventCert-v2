<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\V2\ApiException;
use App\Models\V2\Event;
use App\Services\V2\PublicRegistrationService;
use Illuminate\Http\JsonResponse;

class PublicEventController
{
    public function index(PublicRegistrationService $service): JsonResponse
    {
        return response()->json(['data' => $service->listPublicEvents()]);
    }

    public function show(string $slug, PublicRegistrationService $service): JsonResponse
    {
        $event = Event::query()->where('slug', $slug)->orderBy('id')->first();

        if ($event === null) {
            throw new ApiException('Event tidak ditemukan.', 404, 'event_not_found');
        }

        return response()->json(['data' => $service->publicEvent($event)]);
    }
}
