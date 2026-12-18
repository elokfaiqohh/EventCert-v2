<?php

namespace App\Services\V2;

use App\Exceptions\V2\ApiException;
use App\Http\Resources\V2\ParticipantRowResource;
use App\Models\V2\Attendance;
use App\Models\V2\AuditLog;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AttendanceService
{
    public function list(Organization $organization, Event $event, ?string $search = null): array
    {
        $query = Registration::query()
            ->where('organization_id', $organization->id)
            ->where('event_id', $event->id)
            ->with(['participant', 'event', 'attendance', 'organization'])
            ->orderBy('registered_at');

        if (filled($search)) {
            $term = '%'.str_replace(['%', '_'], ['\%', '\_'], trim((string) $search)).'%';
            $query->where(function ($inner) use ($term): void {
                $inner->where('public_code', 'ilike', $term)
                    ->orWhereHas('participant', function ($participantQuery) use ($term): void {
                        $participantQuery->where('name', 'ilike', $term)
                            ->orWhere('email', 'ilike', $term);
                    });
            });
        }

        return $query->get()
            ->map(fn (Registration $registration) => (new ParticipantRowResource($registration))->resolve())
            ->all();
    }

    public function credential(Organization $organization, int $registrationId): array
    {
        $registration = Registration::query()
            ->where('organization_id', $organization->id)
            ->whereKey($registrationId)
            ->with('event')
            ->first();

        if ($registration === null) {
            throw new ApiException('Registrasi tidak ditemukan.', 404, 'not_found');
        }

        if ($registration->status !== 'registered') {
            throw new ApiException('Registrasi tidak aktif sehingga kredensial check-in tidak tersedia.', 409, 'registration_not_active');
        }

        $token = $registration->check_in_token;
        $expiresAt = $registration->check_in_token_expires_at;

        if ($token === null || $registration->check_in_token_revoked_at !== null || $expiresAt === null || $expiresAt->lte(now())) {
            $token = (string) Str::uuid();
            $expiresAt = $registration->event->ends_at;
            $registration->update([
                'check_in_token' => $token,
                'check_in_token_expires_at' => $expiresAt,
                'check_in_token_revoked_at' => null,
            ]);
        }

        return [
            'registrationId' => (string) $registration->id,
            'eventId' => (string) $registration->event_id,
            'token' => $token,
            'expiresAt' => $expiresAt->toIso8601String(),
        ];
    }

    public function checkInWithToken(Organization $organization, Event $event, string $token, User $actor): array
    {
        if (! Str::isUuid($token)) {
            return ['outcome' => 'invalid_token'];
        }

        $registration = Registration::query()
            ->where('organization_id', $organization->id)
            ->where('check_in_token', $token)
            ->first();

        if ($registration === null) {
            return ['outcome' => 'invalid_token'];
        }

        if ((int) $registration->event_id !== (int) $event->id) {
            return ['outcome' => 'wrong_event'];
        }

        return $this->attempt($organization, $event, $registration, 'qr', $actor);
    }

    public function checkInManually(Organization $organization, Event $event, string $registrationCode, User $actor): array
    {
        if (! Str::isUuid($registrationCode)) {
            return ['outcome' => 'invalid_token'];
        }

        $registration = Registration::query()
            ->where('organization_id', $organization->id)
            ->where('public_code', $registrationCode)
            ->first();

        if ($registration === null) {
            return ['outcome' => 'invalid_token'];
        }

        if ((int) $registration->event_id !== (int) $event->id) {
            return ['outcome' => 'wrong_event'];
        }

        return $this->attempt($organization, $event, $registration, 'manual', $actor);
    }

    private function attempt(Organization $organization, Event $event, Registration $candidate, string $method, User $actor): array
    {
        return DB::transaction(function () use ($organization, $event, $candidate, $method, $actor): array {
            $registration = Registration::query()->whereKey($candidate->id)->lockForUpdate()->first();

            if ($registration === null) {
                return ['outcome' => 'invalid_token'];
            }

            if ($registration->status === 'cancelled') {
                return ['outcome' => 'cancelled'];
            }

            if ($registration->status !== 'registered') {
                return ['outcome' => 'not_eligible'];
            }

            if (
                $registration->check_in_token === null
                || $registration->check_in_token_revoked_at !== null
                || $registration->check_in_token_expires_at === null
                || $registration->check_in_token_expires_at->lte(now())
            ) {
                return ['outcome' => 'not_eligible'];
            }

            $existing = Attendance::query()
                ->where('organization_id', $organization->id)
                ->where('registration_id', $registration->id)
                ->first();

            if ($existing !== null) {
                return [
                    'outcome' => 'already_checked_in',
                    'participant' => $this->participantRow($registration),
                    'attendance' => $this->attendancePayload($existing, $registration),
                ];
            }

            $attendance = Attendance::query()->create([
                'organization_id' => $organization->id,
                'registration_id' => $registration->id,
                'checked_in_by' => $actor->id,
                'checked_in_at' => now(),
                'method' => $method,
            ]);

            AuditLog::query()->create([
                'organization_id' => $organization->id,
                'actor_id' => $actor->id,
                'action' => 'attendance.checked_in',
                'subject_type' => 'attendance',
                'subject_id' => $attendance->id,
                'properties' => [
                    'event_id' => $event->id,
                    'registration_id' => $registration->id,
                    'method' => $method,
                ],
                'occurred_at' => now(),
            ]);

            return [
                'outcome' => 'checked_in',
                'participant' => $this->participantRow($registration),
                'attendance' => $this->attendancePayload($attendance, $registration),
            ];
        });
    }

    private function participantRow(Registration $registration): array
    {
        $registration->load(['participant', 'event', 'attendance', 'organization']);

        return (new ParticipantRowResource($registration))->resolve();
    }

    private function attendancePayload(Attendance $attendance, Registration $registration): array
    {
        return [
            'id' => (string) $attendance->id,
            'organizationId' => (string) $attendance->organization_id,
            'eventId' => (string) $registration->event_id,
            'registrationId' => (string) $attendance->registration_id,
            'checkedInAt' => $attendance->checked_in_at->toIso8601String(),
            'method' => $attendance->method,
        ];
    }
}


