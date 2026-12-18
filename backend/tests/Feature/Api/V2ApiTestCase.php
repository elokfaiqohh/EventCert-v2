<?php

namespace Tests\Feature\Api;

use App\Models\V2\Attendance;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\Participant;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

abstract class V2ApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        if (! extension_loaded('pdo_pgsql')) {
            $this->markTestSkipped('API V2 feature tests require the pdo_pgsql PHP extension.');
        }

        parent::setUp();
    }

    protected function makeOrganization(array $attributes = []): Organization
    {
        return Organization::factory()->create($attributes);
    }

    protected function makeUser(Organization $organization, string $role = 'org_admin', array $attributes = []): User
    {
        $user = User::factory()->create($attributes);
        OrganizationMembership::factory()->create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role' => $role,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        return $user;
    }

    protected function makeEvent(Organization $organization, User $creator, array $overrides = []): Event
    {
        $starts = $overrides['starts_at'] ?? now()->addDays(10)->startOfHour();
        $ends = $overrides['ends_at'] ?? $starts->copy()->addHours(4);

        return Event::query()->create(array_merge([
            'organization_id' => $organization->id,
            'created_by' => $creator->id,
            'name' => 'Integration Test Event '.Str::upper(Str::random(4)),
            'slug' => 'integration-event-'.Str::lower(Str::random(10)),
            'status' => 'published',
            'category' => 'Workshop',
            'location' => 'Jakarta',
            'timezone' => 'Asia/Jakarta',
            'summary' => 'Fictional integration test event.',
            'description' => 'Fictional integration test description.',
            'starts_at' => $starts,
            'ends_at' => $ends,
            'registration_opens_at' => now()->subDay(),
            'registration_closes_at' => $starts->copy()->subDay(),
            'capacity' => 20,
            'settings' => ['organizer' => 'Integration Organizer'],
        ], $overrides));
    }

    protected function makeRegistration(Event $event, array $overrides = []): Registration
    {
        $participant = Participant::factory()->create([
            'organization_id' => $event->organization_id,
            'name' => 'Peserta '.Str::upper(Str::random(4)),
        ]);

        return Registration::query()->create(array_merge([
            'organization_id' => $event->organization_id,
            'event_id' => $event->id,
            'participant_id' => $participant->id,
            'public_code' => (string) Str::uuid(),
            'status' => 'registered',
            'registered_at' => now()->subHour(),
            'check_in_token' => (string) Str::uuid(),
            'check_in_token_expires_at' => $event->ends_at,
        ], $overrides));
    }

    protected function checkIn(Registration $registration, array $overrides = []): Attendance
    {
        return Attendance::query()->create(array_merge([
            'organization_id' => $registration->organization_id,
            'registration_id' => $registration->id,
            'checked_in_at' => now(),
            'method' => 'manual',
        ], $overrides));
    }
}
