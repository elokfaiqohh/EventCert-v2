<?php

namespace App\Http\Resources\V2;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Authorized certificate view for organization members.
 *
 * @mixin \App\Models\V2\Certificate
 */
class CertificateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $registration = $this->registration;
        $event = $this->event;
        $organization = $this->organization;

        $organizer = $event?->settings['organizer'] ?? ($event?->relationLoaded('creator') ? $event->creator?->name : '') ?? '';

        $payload = [
            'id' => (string) $this->id,
            'organizationId' => $organization?->slug ?? (string) $this->organization_id,
            'registrationId' => (string) $this->registration_id,
            'eventId' => (string) $this->event_id,
            'participantName' => $registration?->participant?->name ?? '',
            'eventName' => $event?->name ?? '',
            'certificateNumber' => $this->certificate_number,
            'verificationCode' => $this->verification_code,
            'status' => $this->status,
            'issuedAt' => $this->issued_at?->toIso8601String(),
            'organizationName' => $organization?->name ?? '',
            'organizerName' => $organizer,
            'eventStartsAt' => $event?->starts_at?->toIso8601String() ?? '',
            'eventEndsAt' => $event?->ends_at?->toIso8601String() ?? '',
        ];

        if ($this->revoked_reason !== null) {
            $payload['revokedReason'] = $this->revoked_reason;
        }

        if ($this->revoked_at !== null) {
            $payload['revokedAt'] = $this->revoked_at->toIso8601String();
        }

        return $payload;
    }
}
