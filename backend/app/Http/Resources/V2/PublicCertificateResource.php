<?php

namespace App\Http\Resources\V2;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Minimal public verification payload. Never exposes email, phone, receipt
 * code, internal organization identifiers, or verification secrets.
 *
 * @mixin \App\Models\V2\Certificate
 */
class PublicCertificateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $event = $this->event;
        $organization = $this->organization;
        $organizer = $event?->settings['organizer'] ?? ($event?->relationLoaded('creator') ? $event->creator?->name : '') ?? '';

        return [
            'status' => $this->status,
            'participantName' => $this->registration?->participant?->name ?? '',
            'eventName' => $event?->name ?? '',
            'organizationName' => $organization?->name ?? '',
            'organizerName' => $organizer,
            'certificateNumber' => $this->certificate_number,
            'eventStartsAt' => $event?->starts_at?->toIso8601String() ?? '',
            'eventEndsAt' => $event?->ends_at?->toIso8601String() ?? '',
            'issuedAt' => $this->issued_at?->toIso8601String() ?? '',
        ];
    }
}
