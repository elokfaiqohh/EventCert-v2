<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V2\ParticipantRowResource;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParticipantsController
{
    public function index(Organization $organization, Request $request): JsonResponse
    {
        $query = Registration::query()
            ->where('organization_id', $organization->id)
            ->with(['participant', 'event', 'attendance', 'organization'])
            ->orderByDesc('registered_at');

        if (filled($request->query('search'))) {
            $term = '%'.str_replace(['%', '_'], ['\%', '\_'], trim((string) $request->query('search'))).'%';
            $query->where(function ($inner) use ($term): void {
                $inner->where('public_code', 'ilike', $term)
                    ->orWhereHas('participant', function ($participantQuery) use ($term): void {
                        $participantQuery->where('name', 'ilike', $term)
                            ->orWhere('email', 'ilike', $term);
                    })
                    ->orWhereHas('event', fn ($eventQuery) => $eventQuery->where('name', 'ilike', $term));
            });
        }

        $eventId = $request->query('event_id');
        if (filled($eventId) && $eventId !== 'all') {
            $query->where('event_id', (int) $eventId);
        }

        $registrationStatus = $request->query('registration_status');
        if (filled($registrationStatus) && $registrationStatus !== 'all') {
            $query->where('status', $registrationStatus);
        }

        $attendanceStatus = $request->query('attendance_status');
        if ($attendanceStatus === 'checked_in') {
            $query->whereHas('attendance');
        } elseif ($attendanceStatus === 'not_checked_in') {
            $query->whereDoesntHave('attendance');
        }

        $perPage = min(100, max(1, (int) $request->query('per_page', 10)));
        $page = max(1, (int) $request->query('page', 1));
        $paginator = $query->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'data' => collect($paginator->items())
                ->map(fn (Registration $registration) => (new ParticipantRowResource($registration))->resolve())
                ->all(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }
}
