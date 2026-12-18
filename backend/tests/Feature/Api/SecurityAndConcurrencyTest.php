<?php

namespace Tests\Feature\Api;

use App\Models\V2\Attendance;
use App\Models\V2\Certificate;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use App\Models\V2\User;
use App\Services\V2\AttendanceService;
use App\Services\V2\CertificateService;
use App\Services\V2\PublicRegistrationService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

class SecurityAndConcurrencyTest extends V2ApiTestCase
{
    public function test_suspended_organization_is_blocked_from_private_and_public_endpoints(): void
    {
        $suspendedOrg = $this->makeOrganization(['status' => 'suspended', 'slug' => 'suspended-sec-org']);
        $admin = $this->makeUser($suspendedOrg, 'org_admin');
        $superAdmin = User::factory()->create(['platform_role' => 'super_admin']);
        $event = $this->makeEvent($suspendedOrg, $admin, [
            'status' => 'published',
            'slug' => 'suspended-org-event',
        ]);

        Sanctum::actingAs($admin);
        $this->getJson('/api/v1/organizations/'.$suspendedOrg->slug.'/events')->assertStatus(404);
        $this->getJson('/api/v1/organizations/'.$suspendedOrg->slug.'/dashboard')->assertStatus(404);

        Sanctum::actingAs($superAdmin);
        $this->getJson('/api/v1/organizations/'.$suspendedOrg->slug.'/events')->assertStatus(404);

        $list = $this->getJson('/api/v1/public/events')->assertOk()->json('data');
        $this->assertFalse(collect($list)->contains('slug', $event->slug));

        $this->getJson('/api/v1/public/events/'.$event->slug)->assertStatus(404);
        $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [
            'name' => 'Blocked User',
            'email' => 'blocked@example.test',
        ])->assertStatus(404);
    }

    public function test_stateful_spa_requests_require_csrf_token_and_accept_xsrf_cookie(): void
    {
        $organization = $this->makeOrganization();
        $user = $this->makeUser($organization, 'org_admin', [
            'email' => 'csrf-admin@example.test',
            'password' => Hash::make('secret-pass-123'),
        ]);
        $user->update(['password' => Hash::make('secret-pass-123')]);

        $headers = [
            'Origin' => 'http://localhost:4173',
            'Referer' => 'http://localhost:4173/',
        ];

        $this->assertSame(ValidateCsrfToken::class, config('sanctum.middleware.validate_csrf_token'));

        $csrfResponse = $this->withHeaders($headers)->get('/sanctum/csrf-cookie')->assertNoContent();
        $xsrfCookie = collect($csrfResponse->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === 'XSRF-TOKEN');
        $this->assertNotNull($xsrfCookie);

        $this->withHeaders($headers + ['X-XSRF-TOKEN' => $xsrfCookie->getValue()])
            ->withUnencryptedCookie('XSRF-TOKEN', $xsrfCookie->getValue())
            ->postJson('/api/v1/auth/login', [
                'email' => 'csrf-admin@example.test',
                'password' => 'secret-pass-123',
            ])
            ->assertOk()
            ->assertJsonPath('data.email', 'csrf-admin@example.test');
    }

    public function test_auth_and_public_verification_rate_limits_are_enforced(): void
    {
        $this->withoutMiddleware(ValidateCsrfToken::class);
        $headers = ['Origin' => 'http://localhost:4173', 'Referer' => 'http://localhost:4173/'];

        for ($i = 0; $i < 8; $i++) {
            $res = $this->withHeaders($headers)->postJson('/api/v1/auth/login', [
                'email' => 'nonexistent@example.test',
                'password' => 'wrong-password',
            ]);
            $this->assertSame(401, $res->status());
        }

        $this->withHeaders($headers)->postJson('/api/v1/auth/login', [
            'email' => 'nonexistent@example.test',
            'password' => 'wrong-password',
        ])->assertStatus(429);

        for ($i = 0; $i < 30; $i++) {
            $this->getJson('/api/v1/public/certificates/verify?code='.Str::uuid())->assertOk();
        }

        $this->getJson('/api/v1/public/certificates/verify?code='.Str::uuid())->assertStatus(429);
    }

    public function test_registration_capacity_and_duplicate_invariants_hold_under_repeated_and_db_constraints(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $event = $this->makeEvent($organization, $admin, ['capacity' => 1]);

        $service = app(PublicRegistrationService::class);
        $first = $service->register($event, [
            'name' => 'First Participant',
            'email' => 'first@example.test',
        ]);
        $this->assertSame('registered', $first['status']);

        try {
            $service->register($event, [
                'name' => 'Second Participant',
                'email' => 'second@example.test',
            ]);
            $this->fail('Expected event_full ApiException.');
        } catch (\App\Exceptions\V2\ApiException $e) {
            $this->assertSame(409, $e->status);
            $this->assertSame('event_full', $e->errorCode);
        }

        $this->assertSame(1, Registration::query()->where('event_id', $event->id)->where('status', 'registered')->count());

        $registration = Registration::query()->where('public_code', $first['registrationCode'])->firstOrFail();
        $this->expectException(QueryException::class);
        Registration::query()->create([
            'organization_id' => $organization->id,
            'event_id' => $event->id,
            'participant_id' => $registration->participant_id,
            'public_code' => (string) Str::uuid(),
            'status' => 'registered',
            'registered_at' => now(),
            'check_in_token' => (string) Str::uuid(),
            'check_in_token_expires_at' => $event->ends_at,
        ]);
    }

    public function test_attendance_check_in_is_idempotent_and_db_enforces_single_attendance_per_registration(): void
    {
        $organization = $this->makeOrganization();
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->makeEvent($organization, $staff);
        $registration = $this->makeRegistration($event);

        $service = app(AttendanceService::class);
        $first = $service->checkInWithToken($organization, $event, $registration->check_in_token, $staff);
        $second = $service->checkInManually($organization, $event, $registration->public_code, $staff);

        $this->assertSame('checked_in', $first['outcome']);
        $this->assertSame('already_checked_in', $second['outcome']);
        $this->assertSame(1, Attendance::query()->where('registration_id', $registration->id)->count());

        $this->expectException(QueryException::class);
        Attendance::query()->create([
            'organization_id' => $organization->id,
            'registration_id' => $registration->id,
            'checked_in_by' => $staff->id,
            'checked_in_at' => now(),
            'method' => 'qr',
        ]);
    }

    public function test_certificate_issuance_is_idempotent_and_revoked_certificate_cannot_be_reissued(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization, 'org_admin');
        $event = $this->makeEvent($organization, $admin, [
            'status' => 'completed',
            'starts_at' => now()->subDays(3),
            'ends_at' => now()->subDays(2),
            'registration_opens_at' => now()->subDays(10),
            'registration_closes_at' => now()->subDays(4),
        ]);
        $registration = $this->makeRegistration($event);
        $this->checkIn($registration);

        $service = app(CertificateService::class);
        $issued1 = $service->issue($organization, $registration->id, $admin);
        $issued2 = $service->issue($organization, $registration->id, $admin);

        $this->assertSame($issued1['id'], $issued2['id']);
        $this->assertSame($issued1['certificateNumber'], $issued2['certificateNumber']);
        $this->assertSame(1, Certificate::query()->where('registration_id', $registration->id)->count());

        $service->revoke($organization, (int) $issued1['id'], 'Revoked for security audit test', $admin);

        Sanctum::actingAs($admin);
        $this->postJson('/api/v1/organizations/'.$organization->slug.'/registrations/'.$registration->id.'/certificate')
            ->assertStatus(409)
            ->assertJsonPath('code', 'certificate_revoked');

        $this->get('/api/v1/organizations/'.$organization->slug.'/certificates/'.$issued1['id'].'/pdf')
            ->assertStatus(409)
            ->assertJsonPath('code', 'certificate_revoked');

        $public = $this->getJson('/api/v1/public/certificates/verify?code='.$issued1['verificationCode'])
            ->assertOk()
            ->assertJsonPath('data.status', 'revoked')
            ->assertJsonMissingPath('data.revokedReason')
            ->assertJsonMissingPath('data.email')
            ->assertJsonMissingPath('data.organizationId');
        $this->assertArrayNotHasKey('revokedReason', $public->json('data'));
    }

    public function test_prepare_integration_fixture_command_is_repeatable_and_guarded(): void
    {
        $this->artisan('eventcert:prepare-integration-fixture')
            ->assertExitCode(0);

        $org = Organization::query()->where('slug', 'integration-org')->firstOrFail();
        $budiReg = Registration::query()
            ->where('organization_id', $org->id)
            ->whereHas('participant', fn ($q) => $q->where('email_normalized', 'budi@integration.test'))
            ->firstOrFail();

        $admin = User::query()->where('email', 'integration-admin@integration.test')->firstOrFail();
        $service = app(CertificateService::class);
        $cert = $service->issue($org, $budiReg->id, $admin);
        $service->revoke($org, (int) $cert['id'], 'Testing repeatable reset after revocation', $admin);

        $this->artisan('eventcert:prepare-integration-fixture')
            ->assertExitCode(0);

        $refreshedOrg = Organization::query()->where('slug', 'integration-org')->firstOrFail();
        $this->assertSame(0, Certificate::query()->where('organization_id', $refreshedOrg->id)->count());

        $eligibility = $service->eligibility($refreshedOrg);
        $budiEligibility = collect($eligibility)->firstWhere('participantName', 'Budi Integration');
        $this->assertNotNull($budiEligibility);
        $this->assertTrue($budiEligibility['eligible']);

        $originalDb = Config::get('database.connections.pgsql.database');
        try {
            Config::set('database.connections.pgsql.database', 'eventcert');
            DB::purge('pgsql');
            $this->artisan('eventcert:prepare-integration-fixture')
                ->assertExitCode(1);
        } finally {
            Config::set('database.connections.pgsql.database', $originalDb);
            DB::purge('pgsql');
        }
    }
}
