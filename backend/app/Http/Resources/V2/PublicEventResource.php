<?php

namespace App\Http\Resources\V2;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/**
 * Public-safe event shape. It deliberately omits tenant identifiers and internal settings.
 *
 * @mixin \App\Models\V2\Event
 */
class PublicEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $now = Carbon::now();
        $registered = (int) ($this->registrations_count ?? 0);
        $available = max(0, $this->capacity - $registered);
        $isFull = $available <= 0;
        $opensAt = $this->registration_opens_at;
        $closesAt = $this->registration_closes_at;

        $reason = null;
        if ($this->status !== 'published') {
            $reason = 'Event ini belum dipublikasikan.';
        } elseif ($opensAt !== null && $now->lt($opensAt)) {
            $reason = 'Pendaftaran belum dibuka.';
        } elseif ($closesAt !== null && $now->gt($closesAt)) {
            $reason = 'Periode pendaftaran telah berakhir.';
        } elseif ($isFull) {
            $reason = 'Kapasitas event telah penuh.';
        }

        $isOpen = $reason === null;

        $organizer = $this->settings['organizer'] ?? ($this->relationLoaded('creator') ? $this->creator?->name : '') ?? '';

        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'summary' => $this->summary ?? '',
            'description' => $this->description,
            'status' => $this->status,
            'startsAt' => $this->starts_at->toIso8601String(),
            'endsAt' => $this->ends_at->toIso8601String(),
            'timezone' => $this->timezone,
            'location' => $this->location ?? '',
            'organizer' => $organizer,
            'category' => $this->category ?? '',
            'capacity' => [
                'capacity' => $this->capacity,
                'registered' => $registered,
                'available' => $available,
                'isFull' => $isFull,
            ],
            'registration' => [
                'opensAt' => $opensAt?->toIso8601String(),
                'closesAt' => $closesAt?->toIso8601String() ?? '',
                'isOpen' => $isOpen,
                'reason' => $reason,
            ],
            'canRegister' => $isOpen,
        ];
    }
}
