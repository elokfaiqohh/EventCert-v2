<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\V2\ApiException;
use App\Http\Requests\V1\CheckInByTokenRequest;
use App\Http\Requests\V1\ManualCheckInRequest;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Services\V2\AttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController
{
    public function index(Organization $organization, string $event, Request $request, AttendanceService $service): JsonResponse
    {
        $eventModel = $this->event($organization, $event);

        return response()->json([
            'data' => $service->list($organization, $eventModel, $request->query('search')),
        ]);
    }

    public function credential(Organization $organization, string $registration, AttendanceService $service): JsonResponse
    {
        return response()->json([
            'data' => $service->credential($organization, (int) $registration),
        ]);
    }

    public function checkIn(Organization $organization, string $event, CheckInByTokenRequest $request, AttendanceService $service): JsonResponse
    {
        $eventModel = $this->event($organization, $event);

        return response()->json([
            'data' => $service->checkInWithToken(
                $organization,
                $eventModel,
                (string) $request->validated('token'),
                $request->user()
            ),
        ]);
    }

    public function manual(Organization $organization, string $event, ManualCheckInRequest $request, AttendanceService $service): JsonResponse
    {
        $eventModel = $this->event($organization, $event);

        return response()->json([
            'data' => $service->checkInManually(
                $organization,
                $eventModel,
                (string) $request->validated('registration_code'),
                $request->user()
            ),
        ]);
    }

    private function event(Organization $organization, string $eventId): Event
    {
        $event = Event::query()
            ->where('organization_id', $organization->id)
            ->find((int) $eventId);

        if ($event === null) {
            throw new ApiException('Event tidak ditemukan.', 404, 'not_found');
        }

        return $event;
    }
}
