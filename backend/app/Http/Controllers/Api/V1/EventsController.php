<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\V2\ApiException;
use App\Http\Requests\V1\StoreEventRequest;
use App\Http\Requests\V1\UpdateEventRequest;
use App\Http\Resources\V2\EventResource;
use App\Models\V2\Certificate;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class EventsController
{
    public function index(Organization $organization, Request $request): JsonResponse
    {
        $query = Event::query()
            ->where('organization_id', $organization->id)
            ->with(['organization', 'creator'])
            ->withCount([
                'registrations as registrations_count' => fn ($inner) => $inner->where('status', 'registered'),
                'registrations as attendances_count' => fn ($inner) => $inner->where('status', 'registered')->whereHas('attendance'),
            ])
            ->orderByDesc('starts_at');

        if (filled($request->query('search'))) {
            $term = '%'.str_replace(['%', '_'], ['\%', '\_'], trim((string) $request->query('search'))).'%';
            $query->where(function ($inner) use ($term): void {
                $inner->where('name', 'ilike', $term)
                    ->orWhere('location', 'ilike', $term)
                    ->orWhere('category', 'ilike', $term);
            });
        }

        $status = $request->query('status');
        if (filled($status) && $status !== 'all') {
            $query->where('status', $status);
        }

        $perPage = min(100, max(1, (int) $request->query('per_page', 10)));
        $page = max(1, (int) $request->query('page', 1));
        $paginator = $query->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'data' => collect($paginator->items())
                ->map(fn (Event $event) => (new EventResource($event))->resolve())
                ->all(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function show(Organization $organization, string $event): JsonResponse
    {
        return response()->json(['data' => (new EventResource($this->findEvent($organization, $event, true)))->resolve()]);
    }

    public function store(Organization $organization, StoreEventRequest $request): JsonResponse
    {
        $data = $request->validated();
        $starts = Carbon::parse($data['startsAt']);
        $ends = Carbon::parse($data['endsAt']);
        $opens = isset($data['registrationOpensAt']) ? Carbon::parse($data['registrationOpensAt']) : null;
        $closes = isset($data['registrationClosesAt']) ? Carbon::parse($data['registrationClosesAt']) : null;
        $this->assertSchedule($starts, $ends, $opens, $closes);

        $user = $request->user();
        $status = $data['status'];
        $slug = $this->uniqueSlug($data['name']);

        $event = Event::query()->create([
            'organization_id' => $organization->id,
            'created_by' => $user->id,
            'name' => $data['name'],
            'slug' => $slug,
            'status' => $status,
            'category' => $data['category'] ?? null,
            'location' => $data['location'] ?? null,
            'timezone' => $data['timezone'] ?? $organization->timezone ?? 'Asia/Jakarta',
            'summary' => $data['summary'] ?? null,
            'description' => $data['description'] ?? null,
            'starts_at' => $starts,
            'ends_at' => $ends,
            'registration_opens_at' => $opens,
            'registration_closes_at' => $closes,
            'capacity' => (int) $data['capacity'],
            'settings' => ['organizer' => filled($data['organizer'] ?? null) ? $data['organizer'] : $user->name],
            'published_at' => $status === 'published' ? now() : null,
            'cancelled_at' => $status === 'cancelled' ? now() : null,
        ]);

        return response()->json(['data' => (new EventResource($this->findEvent($organization, (string) $event->id, true)))->resolve()], 201);
    }

    public function update(Organization $organization, string $event, UpdateEventRequest $request): JsonResponse
    {
        $model = $this->findEvent($organization, $event);
        $data = $request->validated();

        $starts = array_key_exists('startsAt', $data) ? Carbon::parse($data['startsAt']) : $model->starts_at;
        $ends = array_key_exists('endsAt', $data) ? Carbon::parse($data['endsAt']) : $model->ends_at;
        $opens = array_key_exists('registrationOpensAt', $data)
            ? ($data['registrationOpensAt'] !== null ? Carbon::parse($data['registrationOpensAt']) : null)
            : $model->registration_opens_at;
        $closes = array_key_exists('registrationClosesAt', $data)
            ? ($data['registrationClosesAt'] !== null ? Carbon::parse($data['registrationClosesAt']) : null)
            : $model->registration_closes_at;
        $this->assertSchedule($starts, $ends, $opens, $closes);

        $updates = [];
        foreach ([
            'name' => 'name',
            'summary' => 'summary',
            'description' => 'description',
            'status' => 'status',
            'category' => 'category',
            'location' => 'location',
            'timezone' => 'timezone',
        ] as $input => $column) {
            if (array_key_exists($input, $data)) {
                $updates[$column] = $data[$input];
            }
        }

        $updates['starts_at'] = $starts;
        $updates['ends_at'] = $ends;
        $updates['registration_opens_at'] = $opens;
        $updates['registration_closes_at'] = $closes;

        if (array_key_exists('capacity', $data)) {
            $updates['capacity'] = (int) $data['capacity'];
        }

        if (array_key_exists('organizer', $data)) {
            $settings = $model->settings ?? [];
            $settings['organizer'] = $data['organizer'] ?? '';
            $updates['settings'] = $settings;
        }

        if (($updates['status'] ?? $model->status) === 'published' && $model->published_at === null) {
            $updates['published_at'] = now();
        }

        if (($updates['status'] ?? $model->status) === 'cancelled') {
            $updates['cancelled_at'] = $model->cancelled_at ?? now();
        } elseif (array_key_exists('status', $updates) && $model->status === 'cancelled') {
            $updates['cancelled_at'] = null;
        }

        $model->update($updates);

        return response()->json(['data' => (new EventResource($this->findEvent($organization, (string) $model->id, true)))->resolve()]);
    }

    public function destroy(Organization $organization, string $event): JsonResponse
    {
        $model = $this->findEvent($organization, $event);

        $hasRegistrations = Registration::query()->where('organization_id', $organization->id)->where('event_id', $model->id)->exists();
        $hasCertificates = Certificate::query()->where('organization_id', $organization->id)->where('event_id', $model->id)->exists();

        if ($hasRegistrations || $hasCertificates) {
            throw new ApiException('Event yang memiliki registrasi atau sertifikat tidak dapat dihapus.', 409, 'event_in_use');
        }

        $model->delete();

        return response()->json(null, 204);
    }

    private function findEvent(Organization $organization, string $eventId, bool $withCounts = false): Event
    {
        $query = Event::query()
            ->where('organization_id', $organization->id)
            ->whereKey((int) $eventId)
            ->with(['organization', 'creator']);

        if ($withCounts) {
            $query->withCount([
                'registrations as registrations_count' => fn ($inner) => $inner->where('status', 'registered'),
                'registrations as attendances_count' => fn ($inner) => $inner->where('status', 'registered')->whereHas('attendance'),
            ]);
        }

        $event = $query->first();

        if ($event === null) {
            throw new ApiException('Event tidak ditemukan.', 404, 'not_found');
        }

        return $event;
    }

    private function assertSchedule(CarbonInterface $starts, CarbonInterface $ends, ?CarbonInterface $opens, ?CarbonInterface $closes): void
    {
        if ($ends->lte($starts)) {
            throw new ApiException('Waktu selesai harus setelah waktu mulai.', 422, 'validation', [
                'endsAt' => ['Waktu selesai harus setelah waktu mulai.'],
            ]);
        }

        if ($opens !== null && $closes !== null && $opens->gte($closes)) {
            throw new ApiException('Pembukaan pendaftaran harus sebelum penutupan.', 422, 'validation', [
                'registrationClosesAt' => ['Pembukaan pendaftaran harus sebelum penutupan.'],
            ]);
        }

        if ($closes !== null && $closes->gt($starts)) {
            throw new ApiException('Penutupan pendaftaran tidak boleh setelah waktu mulai event.', 422, 'validation', [
                'registrationClosesAt' => ['Penutupan pendaftaran tidak boleh setelah waktu mulai event.'],
            ]);
        }
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'event';

        do {
            $slug = Str::limit($base, 160, '').'-'.Str::lower(Str::random(6));
        } while (Event::query()->where('slug', $slug)->exists());

        return $slug;
    }
}
