<?php

namespace App\Console\Commands;

use App\Models\V2\Attendance;
use App\Models\V2\AuditLog;
use App\Models\V2\Certificate;
use App\Models\V2\CertificateTemplate;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\OrganizationInvitation;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\Participant;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Throwable;

class PrepareIntegrationFixtureCommand extends Command
{
    protected $signature = 'eventcert:prepare-integration-fixture
        {--password= : Password for integration fixture users (defaults to INTEGRATION_FIXTURE_PASSWORD or IntegrationPass123!)}';

    protected $description = 'Reset and seed deterministic integration test fixtures strictly on the eventcert_test PostgreSQL database.';

    private const ALLOWED_TEST_DATABASE = 'eventcert_test';
    private const ORGANIZATION_SLUG = 'integration-org';
    private const ADMIN_EMAIL = 'integration-admin@integration.test';
    private const STAFF_EMAIL = 'integration-staff@integration.test';
    private const BUDI_PUBLIC_CODE = '11111111-1111-4111-8111-111111111111';
    private const BUDI_CHECK_IN_TOKEN = '22222222-2222-4222-8222-222222222222';

    public function handle(): int
    {
        if (! app()->environment(['local', 'testing'])) {
            $this->error('Aborted: integration fixtures can only be prepared in local or testing environments.');

            return self::FAILURE;
        }

        $connection = DB::connection();
        $driver = $connection->getDriverName();
        $configuredDb = (string) $connection->getDatabaseName();

        if ($driver !== 'pgsql' || $configuredDb !== self::ALLOWED_TEST_DATABASE) {
            $this->error(sprintf(
                'Aborted: expected pgsql database "%s", got driver="%s" database="%s". Development data was not touched.',
                self::ALLOWED_TEST_DATABASE,
                $driver,
                $configuredDb
            ));

            return self::FAILURE;
        }

        try {
            $actualDb = (string) ($connection->selectOne('select current_database() as db')->db ?? '');
        } catch (Throwable $exception) {
            $this->error('Aborted: unable to verify PostgreSQL current_database(): '.$exception->getMessage());

            return self::FAILURE;
        }

        if ($actualDb !== self::ALLOWED_TEST_DATABASE) {
            $this->error(sprintf(
                'Aborted: PostgreSQL current_database() is "%s", expected "%s". Development data was not touched.',
                $actualDb,
                self::ALLOWED_TEST_DATABASE
            ));

            return self::FAILURE;
        }

        $password = (string) ($this->option('password') ?: env('INTEGRATION_FIXTURE_PASSWORD', 'IntegrationPass123!'));
        $hashedPassword = Hash::make($password);

        DB::transaction(function () use ($hashedPassword): void {
            $existingOrg = Organization::query()->where('slug', self::ORGANIZATION_SLUG)->first();

            if ($existingOrg !== null) {
                AuditLog::query()->where('organization_id', $existingOrg->id)->delete();
                Certificate::query()->where('organization_id', $existingOrg->id)->delete();
                Attendance::query()->where('organization_id', $existingOrg->id)->delete();
                Registration::query()->where('organization_id', $existingOrg->id)->delete();
                Participant::query()->where('organization_id', $existingOrg->id)->delete();
                CertificateTemplate::query()->where('organization_id', $existingOrg->id)->delete();
                Event::query()->where('organization_id', $existingOrg->id)->delete();
                OrganizationInvitation::query()->where('organization_id', $existingOrg->id)->delete();
                OrganizationMembership::query()->where('organization_id', $existingOrg->id)->delete();
                $existingOrg->delete();
            }

            $admin = User::query()->updateOrCreate(
                ['email' => self::ADMIN_EMAIL],
                [
                    'name' => 'Integration Admin',
                    'password' => $hashedPassword,
                    'email_verified_at' => now(),
                    'platform_role' => null,
                ]
            );

            $staff = User::query()->updateOrCreate(
                ['email' => self::STAFF_EMAIL],
                [
                    'name' => 'Integration Staff',
                    'password' => $hashedPassword,
                    'email_verified_at' => now(),
                    'platform_role' => null,
                ]
            );

            $organization = Organization::query()->create([
                'name' => 'Integration Org',
                'slug' => self::ORGANIZATION_SLUG,
                'status' => 'active',
                'timezone' => 'Asia/Jakarta',
                'settings' => ['accent' => '#2563eb', 'integration_fixture' => true],
            ]);

            OrganizationMembership::query()->create([
                'organization_id' => $organization->id,
                'user_id' => $admin->id,
                'role' => 'org_admin',
                'status' => 'active',
                'joined_at' => now(),
            ]);

            OrganizationMembership::query()->create([
                'organization_id' => $organization->id,
                'user_id' => $staff->id,
                'role' => 'staff',
                'status' => 'active',
                'invited_by' => $admin->id,
                'joined_at' => now(),
            ]);

            CertificateTemplate::query()->create([
                'organization_id' => $organization->id,
                'created_by' => $admin->id,
                'name' => 'Integration Default Template',
                'status' => 'active',
                'design' => ['accent' => '#2563eb', 'layout' => 'landscape'],
                'placeholders' => ['participant_name', 'event_name', 'issued_at'],
                'is_default' => true,
            ]);

            $openStarts = now()->addDays(7)->startOfHour();
            Event::query()->create([
                'organization_id' => $organization->id,
                'created_by' => $admin->id,
                'name' => 'Integration Open Event',
                'slug' => 'integration-open-event',
                'status' => 'published',
                'category' => 'Workshop',
                'location' => 'Jakarta Integration Hall',
                'timezone' => 'Asia/Jakarta',
                'summary' => 'Deterministic open event for real API integration testing.',
                'description' => 'Integration test event accepting public registrations and attendance check-in.',
                'starts_at' => $openStarts,
                'ends_at' => $openStarts->copy()->addHours(4),
                'registration_opens_at' => now()->subDays(2)->startOfHour(),
                'registration_closes_at' => $openStarts->copy()->subDay(),
                'capacity' => 50,
                'settings' => ['organizer' => 'Integration Org Team'],
                'published_at' => now()->subDays(2),
            ]);

            $completedStarts = now()->subDays(5)->startOfHour();
            $completedEvent = Event::query()->create([
                'organization_id' => $organization->id,
                'created_by' => $admin->id,
                'name' => 'Integration Completed Event',
                'slug' => 'integration-completed-event',
                'status' => 'completed',
                'category' => 'Conference',
                'location' => 'Bandung Integration Center',
                'timezone' => 'Asia/Jakarta',
                'summary' => 'Deterministic completed event for certificate issuance and revocation testing.',
                'description' => 'Integration test event with an eligible checked-in participant.',
                'starts_at' => $completedStarts,
                'ends_at' => $completedStarts->copy()->addHours(4),
                'registration_opens_at' => $completedStarts->copy()->subDays(10),
                'registration_closes_at' => $completedStarts->copy()->subDay(),
                'capacity' => 50,
                'settings' => ['organizer' => 'Integration Org Team'],
                'published_at' => $completedStarts->copy()->subDays(10),
            ]);

            $budi = Participant::query()->create([
                'organization_id' => $organization->id,
                'name' => 'Budi Integration',
                'email' => 'budi@integration.test',
                'email_normalized' => 'budi@integration.test',
                'phone' => '+628000000001',
                'metadata' => ['fixture' => true],
            ]);

            $budiRegistration = Registration::query()->create([
                'organization_id' => $organization->id,
                'event_id' => $completedEvent->id,
                'participant_id' => $budi->id,
                'public_code' => self::BUDI_PUBLIC_CODE,
                'status' => 'registered',
                'registered_at' => $completedStarts->copy()->subDays(2),
                'check_in_token' => self::BUDI_CHECK_IN_TOKEN,
                'check_in_token_expires_at' => $completedStarts->copy()->addHours(4),
            ]);

            Attendance::query()->create([
                'organization_id' => $organization->id,
                'registration_id' => $budiRegistration->id,
                'checked_in_by' => $staff->id,
                'checked_in_at' => $completedStarts->copy()->addMinutes(15),
                'method' => 'manual',
            ]);
        });

        $this->info(sprintf(
            'Prepared deterministic integration fixture on database "%s" (org=%s, admin=%s).',
            self::ALLOWED_TEST_DATABASE,
            self::ORGANIZATION_SLUG,
            self::ADMIN_EMAIL
        ));

        return self::SUCCESS;
    }
}
