<?php

namespace App\Services\V2;

use App\Exceptions\V2\ApiException;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\Participant;
use App\Models\V2\Registration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PublicRegistrationService
{
    public function listPublicEvents(): array
    {
        $now = now();

        $events = Event::query()
            ->where('status', 'published')
            ->whereHas('organization', fn ($query) => $query->where('status', 'active'))
            ->where(fn ($query) => $query->whereNull('registration_opens_at')->orWhere('registration_opens_at', '<=', $now))
            ->where(fn ($query) => $query->whereNull('registration_closes_at')->orWhere('registration_closes_at', '>=', $now))
            ->with('creator')
            ->withCount(['registrations as registrations_count' => fn ($query) => $query->where('status', 'registered')])
            ->orderBy('starts_at')
            ->get()
            ->filter(fn (Event $event) => $event->registrations_count < $event->capacity)
            ->values();

        return $events->map(fn (Event $event) => (new \App\Http\Resources\V2\PublicEventResource($event))->resolve())->all();
    }

    public function publicEvent(Event $event): array
    {
        $event->loadMissing(['organization', 'creator']);

        if ($event->status !== 'published' || $event->organization?->status !== 'active') {
            throw new ApiException('Event tidak ditemukan.', 404, 'event_not_found');
        }

        $event->loadCount(['registrations as registrations_count' => fn ($query) => $query->where('status', 'registered')]);

        return (new \App\Http\Resources\V2\PublicEventResource($event))->resolve();
    }

    public function register(Event $event, array $data): array
    {
        return DB::transaction(function () use ($event, $data): array {
            $locked = Event::query()->whereKey($event->id)->with('organization')->lockForUpdate()->first();

            if ($locked === null || $locked->status !== 'published' || $locked->organization?->status !== 'active') {
                throw new ApiException('Event tidak ditemukan.', 404, 'event_not_found');
            }

            $now = now();

            if ($locked->registration_opens_at !== null && $now->lt($locked->registration_opens_at)) {
                throw new ApiException('Pendaftaran belum dibuka.', 409, 'registration_closed');
            }

            if ($locked->registration_closes_at !== null && $now->gt($locked->registration_closes_at)) {
                throw new ApiException('Periode pendaftaran telah berakhir.', 409, 'registration_closed');
            }

            $registered = Registration::query()
                ->where('organization_id', $locked->organization_id)
                ->where('event_id', $locked->id)
                ->where('status', 'registered')
                ->count();

            if ($registered >= $locked->capacity) {
                throw new ApiException('Kapasitas event telah penuh.', 409, 'event_full');
            }

            $participant = $this->findOrCreateParticipant($locked->organization_id, $data);

            $registration = Registration::query()
                ->where('organization_id', $locked->organization_id)
                ->where('event_id', $locked->id)
                ->where('participant_id', $participant->id)
                ->first();

            if ($registration !== null && $registration->status !== 'cancelled') {
                throw new ApiException('Email ini sudah terdaftar pada event tersebut.', 409, 'duplicate_registration');
            }

            $tokenData = [
                'check_in_token' => (string) Str::uuid(),
                'check_in_token_expires_at' => $locked->ends_at,
                'check_in_token_revoked_at' => null,
            ];

            if ($registration !== null) {
                $registration->update($tokenData + [
                    'status' => 'registered',
                    'registered_at' => $now,
                    'cancelled_at' => null,
                ]);
            } else {
                $registration = Registration::query()->create($tokenData + [
                    'organization_id' => $locked->organization_id,
                    'event_id' => $locked->id,
                    'participant_id' => $participant->id,
                    'public_code' => (string) Str::uuid(),
                    'status' => 'registered',
                    'registered_at' => $now,
                ]);
            }

            return $this->receipt($registration->fresh(['event', 'participant']));
        });
    }

    public function receiptByCode(string $code): ?array
    {
        if (! Str::isUuid($code)) {
            return null;
        }

        $registration = Registration::query()
            ->where('public_code', $code)
            ->with(['event', 'participant'])
            ->first();

        if ($registration === null || $registration->status !== 'registered') {
            return null;
        }

        if ($registration->check_in_token === null) {
            $registration->update([
                'check_in_token' => (string) Str::uuid(),
                'check_in_token_expires_at' => $registration->event->ends_at,
            ]);
            $registration->refresh();
        }

        return $this->receipt($registration);
    }

    private function findOrCreateParticipant(int $organizationId, array $data): Participant
    {
        $email = trim((string) $data['email']);
        $normalized = mb_strtolower($email);

        $participant = Participant::query()
            ->where('organization_id', $organizationId)
            ->where('email_normalized', $normalized)
            ->first();

        if ($participant !== null) {
            if (isset($data['phone']) && filled($data['phone']) && blank($participant->phone)) {
                $participant->update(['phone' => trim((string) $data['phone'])]);
            }

            return $participant;
        }

        $now = now();
        DB::table('participants')->insertOrIgnore([
            'organization_id' => $organizationId,
            'name' => trim((string) $data['name']),
            'email' => $email,
            'email_normalized' => $normalized,
            'phone' => filled($data['phone'] ?? null) ? trim((string) $data['phone']) : null,
            'metadata' => json_encode([]),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return Participant::query()
            ->where('organization_id', $organizationId)
            ->where('email_normalized', $normalized)
            ->firstOrFail();
    }

    private function receipt(Registration $registration): array
    {
        $event = $registration->event;
        $participant = $registration->participant;

        return [
            'registrationCode' => $registration->public_code,
            'checkInToken' => $registration->check_in_token,
            'status' => 'registered',
            'registeredAt' => $registration->registered_at->toIso8601String(),
            'participant' => [
                'name' => $participant->name,
                'email' => $participant->email,
            ],
            'event' => [
                'slug' => $event->slug,
                'name' => $event->name,
                'startsAt' => $event->starts_at->toIso8601String(),
                'endsAt' => $event->ends_at->toIso8601String(),
                'location' => $event->location ?? '',
            ],
        ];
    }
}
