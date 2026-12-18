<?php

namespace App\Http\Resources\V2;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Presents a registration as a participant row for attendance and participant lists.
 *
 * @mixin \App\Models\V2\Registration
 */
class ParticipantRowResource extends JsonResource
{
    private const PALETTE = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#0891b2', '#4f46e5', '#be123c'];

    public function toArray(Request $request): array
    {
        $participant = $this->participant;
        $event = $this->event;
        $attendance = $this->attendance;
        $name = $participant?->name ?? '';

        return [
            'id' => (string) $this->participant_id,
            'organizationId' => $this->organization?->slug ?? (string) $this->organization_id,
            'name' => $name,
            'email' => $participant?->email ?? '',
            'organization' => $participant?->metadata['organization'] ?? null,
            'phone' => $participant?->phone,
            'avatarColor' => self::PALETTE[crc32($name) % count(self::PALETTE)],
            'registrationId' => (string) $this->id,
            'registrationCode' => $this->public_code,
            'eventId' => (string) $this->event_id,
            'eventName' => $event?->name ?? '',
            'registrationStatus' => $this->status,
            'attendanceStatus' => $attendance !== null ? 'checked_in' : 'not_checked_in',
            'registeredAt' => $this->registered_at->toIso8601String(),
            'checkedInAt' => $attendance?->checked_in_at?->toIso8601String(),
            'checkInMethod' => $attendance?->method,
        ];
    }
}
