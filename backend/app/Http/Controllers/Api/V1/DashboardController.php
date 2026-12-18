<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V2\EventResource;
use App\Models\V2\Attendance;
use App\Models\V2\Certificate;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class DashboardController
{
    public function show(Organization $organization): JsonResponse
    {
        $registrations = Registration::query()
            ->where('organization_id', $organization->id)
            ->where('status', '!=', 'cancelled')
            ->get(['participant_id', 'status', 'registered_at']);

        $confirmed = $registrations->where('status', 'registered');
        $checkedIn = Attendance::query()
            ->where('organization_id', $organization->id)
            ->whereHas('registration', fn ($query) => $query->where('status', 'registered'))
            ->count();

        $monthStart = now()->startOfMonth();
        $previousStart = now()->subMonthNoOverflow()->startOfMonth();

        $registrationsThisMonth = $registrations->filter(fn (Registration $registration) => $registration->registered_at->gte($monthStart))->count();
        $previousMonthRegistrations = $registrations->filter(
            fn (Registration $registration) => $registration->registered_at->gte($previousStart) && $registration->registered_at->lt($monthStart)
        )->count();

        $registrationTrend = collect(range(5, 0))->map(function (int $monthsAgo) use ($registrations): array {
            $month = now()->startOfMonth()->subMonthsNoOverflow($monthsAgo);
            $value = $registrations->filter(
                fn (Registration $registration) => $registration->registered_at->year === $month->year
                    && $registration->registered_at->month === $month->month
            )->count();

            return [
                'label' => $month->locale('id')->translatedFormat('M'),
                'value' => $value,
            ];
        })->all();

        $completedEvents = Event::query()
            ->where('organization_id', $organization->id)
            ->where('status', 'completed')
            ->withCount([
                'registrations as registrations_count' => fn ($query) => $query->where('status', '!=', 'cancelled'),
                'registrations as attendances_count' => fn ($query) => $query->where('status', '!=', 'cancelled')->whereHas('attendance'),
            ])
            ->orderByDesc('starts_at')
            ->get()
            ->map(fn (Event $event) => [
                'eventId' => (string) $event->id,
                'eventName' => $event->name,
                'checkedIn' => (int) $event->attendances_count,
                'registered' => (int) $event->registrations_count,
            ])
            ->all();

        $upcomingEvents = Event::query()
            ->where('organization_id', $organization->id)
            ->whereIn('status', ['published', 'ongoing'])
            ->with(['organization', 'creator'])
            ->withCount([
                'registrations as registrations_count' => fn ($query) => $query->where('status', 'registered'),
                'registrations as attendances_count' => fn ($query) => $query->where('status', 'registered')->whereHas('attendance'),
            ])
            ->orderBy('starts_at')
            ->limit(4)
            ->get()
            ->map(fn (Event $event) => (new EventResource($event))->resolve())
            ->all();

        $totalCapacity = (int) Event::query()
            ->where('organization_id', $organization->id)
            ->where('status', '!=', 'cancelled')
            ->sum('capacity');

        return response()->json([
            'data' => [
                'events' => Event::query()->where('organization_id', $organization->id)->whereIn('status', ['published', 'ongoing'])->count(),
                'participants' => $registrations->pluck('participant_id')->unique()->count(),
                'attendanceRate' => $confirmed->count() > 0 ? (int) round(($checkedIn / $confirmed->count()) * 100) : 0,
                'certificatesIssued' => Certificate::query()->where('organization_id', $organization->id)->where('status', 'issued')->count(),
                'registrationsThisMonth' => $registrationsThisMonth,
                'previousMonthRegistrations' => $previousMonthRegistrations,
                'checkedIn' => $checkedIn,
                'capacity' => $totalCapacity,
                'registrationTrend' => $registrationTrend,
                'attendanceByEvent' => $completedEvents,
                'upcomingEvents' => $upcomingEvents,
                'recentActivity' => $this->recentActivity($organization),
            ],
        ]);
    }

    private function recentActivity(Organization $organization): array
    {
        $activities = collect();

        Registration::query()
            ->where('organization_id', $organization->id)
            ->with(['participant', 'event'])
            ->latest('registered_at')
            ->limit(5)
            ->get()
            ->each(function (Registration $registration) use ($activities, $organization): void {
                $activities->push([
                    'id' => 'registration-'.$registration->id,
                    'organizationId' => $organization->slug,
                    'title' => 'Pendaftaran baru',
                    'detail' => ($registration->participant?->name ?? 'Peserta').' mendaftar '.($registration->event?->name ?? 'event'),
                    'createdAt' => $registration->registered_at->toIso8601String(),
                    'kind' => 'registration',
                ]);
            });

        Attendance::query()
            ->where('organization_id', $organization->id)
            ->with('registration.participant', 'registration.event')
            ->latest('checked_in_at')
            ->limit(5)
            ->get()
            ->each(function (Attendance $attendance) use ($activities, $organization): void {
                $activities->push([
                    'id' => 'attendance-'.$attendance->id,
                    'organizationId' => $organization->slug,
                    'title' => 'Check-in peserta',
                    'detail' => ($attendance->registration?->participant?->name ?? 'Peserta').' check-in di '.($attendance->registration?->event?->name ?? 'event'),
                    'createdAt' => $attendance->checked_in_at->toIso8601String(),
                    'kind' => 'attendance',
                ]);
            });

        Certificate::query()
            ->where('organization_id', $organization->id)
            ->with(['registration.participant', 'event'])
            ->latest('issued_at')
            ->limit(5)
            ->get()
            ->each(function (Certificate $certificate) use ($activities, $organization): void {
                if ($certificate->issued_at === null) {
                    return;
                }
                $activities->push([
                    'id' => 'certificate-'.$certificate->id,
                    'organizationId' => $organization->slug,
                    'title' => 'Sertifikat diterbitkan',
                    'detail' => ($certificate->registration?->participant?->name ?? 'Peserta').' - '.($certificate->event?->name ?? 'event'),
                    'createdAt' => $certificate->issued_at->toIso8601String(),
                    'kind' => 'certificate',
                ]);
            });

        Event::query()
            ->where('organization_id', $organization->id)
            ->latest('updated_at')
            ->limit(4)
            ->get()
            ->each(function (Event $event) use ($activities, $organization): void {
                $activities->push([
                    'id' => 'event-'.$event->id,
                    'organizationId' => $organization->slug,
                    'title' => 'Event diperbarui',
                    'detail' => $event->name,
                    'createdAt' => Carbon::parse($event->updated_at)->toIso8601String(),
                    'kind' => 'event',
                ]);
            });

        return $activities
            ->sortByDesc(fn (array $activity) => $activity['createdAt'])
            ->take(8)
            ->values()
            ->all();
    }
}
