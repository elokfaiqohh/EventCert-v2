<?php

namespace App\Http\Resources\V2;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\V2\Organization */
class OrganizationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $name = $this->name;
        $initials = collect(preg_split('/\s+/', trim($name)) ?: [])
            ->filter()
            ->take(2)
            ->map(fn (string $part) => mb_strtoupper(mb_substr($part, 0, 1)))
            ->implode('');

        return [
            'id' => $this->slug,
            'name' => $name,
            'slug' => $this->slug,
            'initials' => $initials !== '' ? $initials : 'EC',
            'accent' => $this->settings['accent'] ?? '#2563eb',
        ];
    }
}
