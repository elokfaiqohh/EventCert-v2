<?php

namespace App\Http\Resources\V2;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\V2\Event */
class EventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $organization = $this->whenLoaded('organization');
        $creator = $this->whenLoaded('creator');

        $registrationCount = $this->registrations_count
            ?? ($this->relationLoaded('registrations') ? $this->registrations->where('status', 'registered')->count() : 0);
        $attendanceCount = $this->attendances_count
            ?? ($this->relationLoaded('registrations') ? $this->registrations->whereNotNull('attendance')->count() : 0);

        return [
            'id' => (string) $this->id,
            'organizationId' => $this->relationLoaded('organization') && $this->organization !== null
                ? $this->organization->slug
                : (string) $this->organization_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'summary' => $this->summary ?? '',
            'status' => $this->status,
            'startsAt' => $this->starts_at->toIso8601String(),
            'endsAt' => $this->ends_at->toIso8601String(),
            'registrationOpensAt' => $this->registration_opens_at?->toIso8601String(),
            'registrationClosesAt' => $this->registration_closes_at?->toIso8601String() ?? '',
            'capacity' => $this->capacity,
            'location' => $this->location ?? '',
            'organizer' => $this->settings['organizer'] ?? ($this->relationLoaded('creator') ? $this->creator?->name : '') ?? '',
            'category' => $this->category ?? '',
            'description' => $this->description,
            'timezone' => $this->timezone,
            'registrationCount' => $registrationCount,
            'attendanceCount' => $attendanceCount,
        ];
    }
}
