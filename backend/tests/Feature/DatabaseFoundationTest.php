<?php

namespace Tests\Feature;

use App\Models\V2\Event;
use App\Models\V2\Attendance;
use App\Models\V2\Organization;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\Participant;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Database\Seeders\EventCertDevelopmentSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class DatabaseFoundationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        if (! extension_loaded('pdo_pgsql')) {
            $this->markTestSkipped('PostgreSQL verification requires the pdo_pgsql PHP extension.');
        }

        parent::setUp();
    }

    public function test_database_connection_and_v2_migrations_use_postgresql_schema(): void
    {
        $this->assertSame('pgsql', DB::connection()->getDriverName());
        $this->assertStringContainsString('PostgreSQL', DB::selectOne('select version() as version')->version);

        foreach ([
            'organizations', 'users', 'organization_memberships', 'organization_invitations',
            'platform_settings', 'events', 'event_assignments', 'participants', 'registrations',
            'attendances', 'certificate_templates', 'certificates', 'audit_logs', 'sessions',
            'jobs', 'job_batches', 'failed_jobs', 'cache', 'cache_locks', 'password_reset_tokens',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing expected table [{$table}].");
        }
    }

    public function test_health_endpoint_reports_application_and_database_without_connection_details(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('application', 'EventCert API')
            ->assertJsonPath('database', 'connected')
            ->assertJsonMissingPath('password')
            ->assertJsonMissingPath('host');
    }

    public function test_organization_participant_email_is_unique_within_tenant(): void
    {
        $organization = Organization::factory()->create();
        Participant::factory()->create([
            'organization_id' => $organization->id,
            'email' => 'person@example.test',
            'email_normalized' => 'person@example.test',
        ]);

        $this->expectException(QueryException::class);
        Participant::factory()->create([
            'organization_id' => $organization->id,
            'email' => 'PERSON@example.test',
            'email_normalized' => 'person@example.test',
        ]);
    }

    public function test_composite_foreign_keys_prevent_cross_organization_event_registration(): void
    {
        $organizationA = Organization::factory()->create();
        $organizationB = Organization::factory()->create();
        $admin = User::factory()->create();
        OrganizationMembership::factory()->create([
            'organization_id' => $organizationA->id,
            'user_id' => $admin->id,
            'role' => 'org_admin',
        ]);

        $start = now()->addDays(10);
        $event = Event::factory()->create([
            'organization_id' => $organizationA->id,
            'created_by' => $admin->id,
            'starts_at' => $start,
            'ends_at' => $start->copy()->addHours(2),
            'registration_closes_at' => $start->copy()->subDay(),
        ]);
        $participantFromOtherTenant = Participant::factory()->create(['organization_id' => $organizationB->id]);

        $this->expectException(QueryException::class);
        Registration::query()->create([
            'organization_id' => $organizationA->id,
            'event_id' => $event->id,
            'participant_id' => $participantFromOtherTenant->id,
            'public_code' => (string) Str::uuid(),
            'status' => 'registered',
        ]);
    }

    public function test_event_participant_pair_is_unique_within_an_organization(): void
    {
        $event = Event::factory()->create();
        $participant = Participant::factory()->create(['organization_id' => $event->organization_id]);
        $registrationData = [
            'organization_id' => $event->organization_id,
            'event_id' => $event->id,
            'participant_id' => $participant->id,
            'public_code' => (string) Str::uuid(),
            'status' => 'registered',
        ];
        Registration::query()->create($registrationData);

        $this->expectException(QueryException::class);
        Registration::query()->create([...$registrationData, 'public_code' => (string) Str::uuid()]);
    }

    public function test_only_one_attendance_record_can_exist_per_registration(): void
    {
        $attendance = Attendance::factory()->create();

        $this->expectException(QueryException::class);
        Attendance::query()->create([
            'organization_id' => $attendance->organization_id,
            'registration_id' => $attendance->registration_id,
            'checked_in_at' => now(),
            'method' => 'qr',
        ]);
    }

    public function test_event_creator_must_be_a_member_of_the_same_organization(): void
    {
        $organization = Organization::factory()->create();
        $otherOrganization = Organization::factory()->create();
        $outsider = User::factory()->create();
        OrganizationMembership::factory()->create([
            'organization_id' => $otherOrganization->id,
            'user_id' => $outsider->id,
        ]);

        $this->expectException(QueryException::class);
        Event::factory()->create([
            'organization_id' => $organization->id,
            'created_by' => $outsider->id,
        ]);
    }

    public function test_development_seeder_creates_consistent_fictional_records(): void
    {
        $this->seed(EventCertDevelopmentSeeder::class);

        $this->assertSame(2, Organization::query()->count());
        $this->assertSame(4, OrganizationMembership::query()->count());
        $this->assertSame(2, Event::query()->count());
        $this->assertSame(12, Participant::query()->count());
        $this->assertSame(12, Registration::query()->count());
        $this->assertSame(6, DB::table('attendances')->count());
        $this->assertSame(4, DB::table('certificates')->count());
    }
}
