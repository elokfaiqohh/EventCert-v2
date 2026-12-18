<?php

namespace Tests\Feature\Api;

use App\Models\V2\Certificate;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

class AuthWorkspaceEventsTest extends V2ApiTestCase
{
    public function test_private_endpoints_require_authentication(): void
    {
        $organization = $this->makeOrganization();

        $this->getJson('/api/v1/organizations')->assertStatus(401);
        $this->getJson('/api/v1/organizations/'.$organization->slug.'/events')->assertStatus(401);
        $this->getJson('/api/v1/organizations/'.$organization->slug.'/participants')->assertStatus(401);
        $this->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_stateful_spa_login_me_and_logout_use_session_auth(): void
    {
        $organization = $this->makeOrganization(['name' => 'Session Org']);
        $user = $this->makeUser($organization, 'org_admin', [
            'email' => 'session-admin@example.test',
            'password' => Hash::make('correct-password-123'),
        ]);
        $user->update(['password' => Hash::make('correct-password-123')]);

        $this->withoutMiddleware(ValidateCsrfToken::class);
        $headers = ['Origin' => 'http://localhost:4173', 'Referer' => 'http://localhost:4173/'];

        $this->withHeaders($headers)->postJson('/api/v1/auth/login', [
            'email' => 'session-admin@example.test',
            'password' => 'wrong-password',
        ])->assertStatus(401);

        $response = $this->withHeaders($headers)->postJson('/api/v1/auth/login', [
            'email' => 'SESSION-ADMIN@EXAMPLE.TEST',
            'password' => 'correct-password-123',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.email', 'session-admin@example.test')
            ->assertJsonPath('data.organizations.0.id', $organization->slug)
            ->assertJsonMissingPath('data.password');
        $this->assertAuthenticatedAs($user, 'web');

        $this->actingAs($user, 'web');
        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.name', $user->name)
            ->assertJsonMissingPath('data.password');

        $this->postJson('/api/v1/auth/logout')->assertOk();
        $this->assertGuest('web');
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_login_rejects_user_without_active_organization(): void
    {
        $user = User::factory()->create([
            'email' => 'no-org@example.test',
            'password' => Hash::make('correct-password-123'),
        ]);
        $user->update(['password' => Hash::make('correct-password-123')]);

        $this->withoutMiddleware(ValidateCsrfToken::class);
        $this->withHeaders(['Origin' => 'http://localhost:4173', 'Referer' => 'http://localhost:4173/'])
            ->postJson('/api/v1/auth/login', [
                'email' => 'no-org@example.test',
                'password' => 'correct-password-123',
            ])->assertStatus(403);
    }

    public function test_workspace_lists_only_active_memberships_and_super_admin_sees_active_organizations(): void
    {
        $orgA = $this->makeOrganization(['name' => 'Alpha Org']);
        $orgB = $this->makeOrganization(['name' => 'Beta Org']);
        $suspended = $this->makeOrganization(['name' => 'Suspended Org', 'status' => 'suspended']);
        $user = $this->makeUser($orgA);
        OrganizationMembership::factory()->create([
            'organization_id' => $orgB->id,
            'user_id' => $user->id,
            'role' => 'staff',
            'status' => 'suspended',
        ]);
        OrganizationMembership::factory()->create([
            'organization_id' => $suspended->id,
            'user_id' => $user->id,
            'role' => 'staff',
            'status' => 'active',
        ]);

        Sanctum::actingAs($user);
        $this->getJson('/api/v1/organizations')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $orgA->slug)
            ->assertJsonPath('data.0.slug', $orgA->slug)
            ->assertJsonMissingPath('data.0.settings');

        $superAdmin = User::factory()->create(['platform_role' => 'super_admin']);
        Sanctum::actingAs($superAdmin);
        $this->getJson('/api/v1/organizations')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_events_crud_validation_role_and_tenant_isolation(): void
    {
        $organization = $this->makeOrganization();
        $otherOrganization = $this->makeOrganization();
        $admin = $this->makeUser($organization, 'org_admin');
        $staff = $this->makeUser($organization, 'staff');
        $organizer = $this->makeUser($organization, 'organizer');
        $otherAdmin = $this->makeUser($otherOrganization);

        Sanctum::actingAs($staff);
        $this->postJson('/api/v1/organizations/'.$organization->slug.'/events', $this->eventPayload())->assertStatus(403);

        Sanctum::actingAs($organizer);
        $create = $this->postJson('/api/v1/organizations/'.$organization->slug.'/events', $this->eventPayload());
        $create->assertCreated()
            ->assertJsonPath('data.name', 'Product Design Forum')
            ->assertJsonPath('data.organizationId', $organization->slug)
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.capacity', 80)
            ->assertJsonPath('data.registrationCount', 0)
            ->assertJsonPath('data.attendanceCount', 0);
        $eventId = $create->json('data.id');
        $event = Event::query()->findOrFail($eventId);
        $this->assertSame($organizer->id, $event->created_by);
        $this->assertSame('Alya Putri', $event->settings['organizer']);
        $this->assertNotNull($event->published_at);

        $this->postJson('/api/v1/organizations/'.$organization->slug.'/events', array_merge($this->eventPayload(), [
            'endsAt' => '2027-03-20T08:00:00Z',
        ]))->assertStatus(422)->assertJsonValidationErrors(['endsAt']);

        $this->postJson('/api/v1/organizations/'.$organization->slug.'/events', array_merge($this->eventPayload(), [
            'registrationClosesAt' => '2027-03-21T08:00:00Z',
        ]))->assertStatus(422)->assertJsonValidationErrors(['registrationClosesAt']);

        Sanctum::actingAs($admin);
        $list = $this->getJson('/api/v1/organizations/'.$organization->slug.'/events?search=Design&status=published&per_page=1');
        $list->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $eventId)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.last_page', 1);

        $this->getJson('/api/v1/organizations/'.$organization->slug.'/events/'.$eventId)
            ->assertOk()
            ->assertJsonPath('data.name', 'Product Design Forum')
            ->assertJsonPath('data.organizer', 'Alya Putri');

        $this->patchJson('/api/v1/organizations/'.$organization->slug.'/events/'.$eventId, [
            'name' => 'Updated Product Forum',
            'capacity' => 120,
            'status' => 'ongoing',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Updated Product Forum')
            ->assertJsonPath('data.capacity', 120)
            ->assertJsonPath('data.status', 'ongoing');

        $this->getJson('/api/v1/organizations/'.$otherOrganization->slug.'/events/'.$eventId)->assertStatus(404);
        Sanctum::actingAs($otherAdmin);
        $this->getJson('/api/v1/organizations/'.$organization->slug.'/events/'.$eventId)->assertStatus(404);

        Sanctum::actingAs($admin);
        $this->deleteJson('/api/v1/organizations/'.$organization->slug.'/events/'.$eventId)->assertNoContent();
        $this->assertDatabaseMissing('events', ['id' => $eventId]);

        $withRegistration = $this->makeEvent($organization, $admin);
        $this->makeRegistration($withRegistration);
        $this->deleteJson('/api/v1/organizations/'.$organization->slug.'/events/'.$withRegistration->id)
            ->assertStatus(409)
            ->assertJsonPath('code', 'event_in_use');
    }

    public function test_participants_list_supports_filters_search_pagination_and_tenant_scope(): void
    {
        $organization = $this->makeOrganization();
        $otherOrganization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $eventA = $this->makeEvent($organization, $admin, ['name' => 'Event Alpha']);
        $eventB = $this->makeEvent($organization, $admin, ['name' => 'Event Beta']);

        $regA = $this->makeRegistration($eventA);
        $regA->participant->update(['name' => 'Budi Santoso', 'email' => 'budi@example.test', 'email_normalized' => 'budi@example.test']);
        $this->checkIn($regA);

        $regB = $this->makeRegistration($eventB);
        $regB->participant->update(['name' => 'Siti Aminah', 'email' => 'siti@example.test', 'email_normalized' => 'siti@example.test']);

        $regC = $this->makeRegistration($eventA, ['status' => 'cancelled', 'cancelled_at' => now()]);
        $regC->participant->update(['name' => 'Andi Wijaya', 'email' => 'andi@example.test', 'email_normalized' => 'andi@example.test']);

        $otherEvent = $this->makeEvent($otherOrganization, $this->makeUser($otherOrganization));
        $otherReg = $this->makeRegistration($otherEvent);
        $otherReg->participant->update(['name' => 'Budi Other Tenant']);

        Sanctum::actingAs($admin);
        $base = '/api/v1/organizations/'.$organization->slug.'/participants';

        $this->getJson($base)->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.total', 3);

        $this->getJson($base.'?event_id='.$eventA->id)->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2);

        $this->getJson($base.'?registration_status=cancelled')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Andi Wijaya');

        $this->getJson($base.'?attendance_status=checked_in')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Budi Santoso')
            ->assertJsonPath('data.0.attendanceStatus', 'checked_in');

        $this->getJson($base.'?attendance_status=not_checked_in')->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson($base.'?search=siti@example.test')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.registrationId', (string) $regB->id);

        $this->getJson($base.'?search=Other+Tenant')->assertOk()->assertJsonCount(0, 'data');

        $page = $this->getJson($base.'?per_page=1&page=2')->assertOk();
        $page->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 3);
    }

    public function test_dashboard_returns_tenant_scoped_statistics_and_recent_activity(): void
    {
        $organization = $this->makeOrganization();
        $otherOrganization = $this->makeOrganization();
        $admin = $this->makeUser($organization);

        $published = $this->makeEvent($organization, $admin, ['capacity' => 10]);
        $registrationA = $this->makeRegistration($published);
        $registrationA->update(['registered_at' => now()->subHour()]);
        $this->checkIn($registrationA);
        $registrationB = $this->makeRegistration($published);
        $registrationB->update(['registered_at' => now()->subHour()]);
        Certificate::query()->create([
            'organization_id' => $organization->id,
            'event_id' => $published->id,
            'registration_id' => $registrationA->id,
            'certificate_number' => 'EC-DASH-'.rand(1000, 9999),
            'verification_code' => (string) \Illuminate\Support\Str::uuid(),
            'status' => 'issued',
            'issued_at' => now(),
        ]);

        $otherEvent = $this->makeEvent($otherOrganization, $this->makeUser($otherOrganization));
        $this->makeRegistration($otherEvent);

        Sanctum::actingAs($admin);
        $response = $this->getJson('/api/v1/organizations/'.$organization->slug.'/dashboard');

        $response->assertOk()
            ->assertJsonPath('data.events', 1)
            ->assertJsonPath('data.participants', 2)
            ->assertJsonPath('data.attendanceRate', 50)
            ->assertJsonPath('data.certificatesIssued', 1)
            ->assertJsonPath('data.checkedIn', 1)
            ->assertJsonPath('data.capacity', 10)
            ->assertJsonPath('data.registrationsThisMonth', 2)
            ->assertJsonCount(6, 'data.registrationTrend')
            ->assertJsonCount(1, 'data.upcomingEvents')
            ->assertJsonPath('data.upcomingEvents.0.id', (string) $published->id);

        $this->assertNotEmpty($response->json('data.recentActivity'));
        $this->assertSame($organization->slug, $response->json('data.recentActivity.0.organizationId'));
        foreach ($response->json('data.recentActivity') as $activity) {
            $this->assertNotSame($otherOrganization->slug, $activity['organizationId']);
        }
    }

    private function eventPayload(): array
    {
        return [
            'name' => 'Product Design Forum',
            'summary' => 'A fictional event used by integration tests.',
            'status' => 'published',
            'startsAt' => '2027-03-20T09:00:00Z',
            'endsAt' => '2027-03-20T15:00:00Z',
            'registrationClosesAt' => '2027-03-19T18:00:00Z',
            'capacity' => 80,
            'location' => 'Jakarta',
            'category' => 'Conference',
            'organizer' => 'Alya Putri',
        ];
    }
}
