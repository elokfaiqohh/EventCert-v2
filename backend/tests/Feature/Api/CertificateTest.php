<?php

namespace Tests\Feature\Api;

use App\Models\V2\Certificate;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

class CertificateTest extends V2ApiTestCase
{
    private function completedEvent(Organization $organization, User $creator, array $overrides = []): Event
    {
        $starts = now()->subDays(5)->startOfHour();

        return $this->makeEvent($organization, $creator, array_merge([
            'status' => 'completed',
            'starts_at' => $starts,
            'ends_at' => $starts->copy()->addHours(4),
            'registration_opens_at' => $starts->copy()->subDays(10),
            'registration_closes_at' => $starts->copy()->subDay(),
        ], $overrides));
    }

    private function makeCertificate(Registration $registration, string $status = 'issued', array $overrides = []): Certificate
    {
        $data = [
            'organization_id' => $registration->organization_id,
            'event_id' => $registration->event_id,
            'registration_id' => $registration->id,
            'certificate_number' => 'EC-TEST-'.Str::upper(Str::random(10)),
            'verification_code' => (string) Str::uuid(),
            'status' => $status,
            'issued_at' => $status === 'pending' ? null : now(),
        ];

        if ($status === 'revoked') {
            $data['revoked_at'] = now();
            $data['revoked_reason'] = 'Fixture revoked reason';
        }

        return Certificate::query()->create(array_merge($data, $overrides));
    }

    public function test_eligibility_reports_all_requirements_and_existing_certificate_status(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);

        $completed = $this->completedEvent($organization, $admin);
        $eligible = $this->makeRegistration($completed);
        $this->checkIn($eligible);

        $noAttendance = $this->makeRegistration($completed);
        $cancelled = $this->makeRegistration($completed, ['status' => 'cancelled', 'cancelled_at' => now()]);
        $waitlisted = $this->makeRegistration($completed, ['status' => 'waitlisted']);

        $issuedRegistration = $this->makeRegistration($completed);
        $this->checkIn($issuedRegistration);
        $this->makeCertificate($issuedRegistration, 'issued');

        $revokedRegistration = $this->makeRegistration($completed);
        $this->checkIn($revokedRegistration);
        $this->makeCertificate($revokedRegistration, 'revoked');

        $pendingRegistration = $this->makeRegistration($completed);
        $this->checkIn($pendingRegistration);
        $this->makeCertificate($pendingRegistration, 'pending');

        $published = $this->makeEvent($organization, $admin);
        $notCompleted = $this->makeRegistration($published);
        $this->checkIn($notCompleted);

        Sanctum::actingAs($admin);
        $response = $this->getJson('/api/v1/organizations/'.$organization->slug.'/certificates/eligibility');

        $response->assertOk()->assertJsonCount(8, 'data');
        $rows = collect($response->json('data'))->keyBy('registrationId');

        $this->assertTrue($rows[$eligible->id]['eligible']);
        $this->assertArrayNotHasKey('reason', $rows[$eligible->id]);

        $this->assertFalse($rows[$noAttendance->id]['eligible']);
        $this->assertSame('Peserta belum melakukan check-in.', $rows[$noAttendance->id]['reason']);

        $this->assertFalse($rows[$cancelled->id]['eligible']);
        $this->assertSame('Registrasi telah dibatalkan.', $rows[$cancelled->id]['reason']);

        $this->assertFalse($rows[$waitlisted->id]['eligible']);
        $this->assertSame('Registrasi belum berstatus terdaftar.', $rows[$waitlisted->id]['reason']);

        $this->assertFalse($rows[$issuedRegistration->id]['eligible']);
        $this->assertSame('issued', $rows[$issuedRegistration->id]['certificateStatus']);

        $this->assertFalse($rows[$revokedRegistration->id]['eligible']);
        $this->assertSame('revoked', $rows[$revokedRegistration->id]['certificateStatus']);

        $this->assertTrue($rows[$pendingRegistration->id]['eligible']);
        $this->assertSame('pending', $rows[$pendingRegistration->id]['certificateStatus']);

        $this->assertFalse($rows[$notCompleted->id]['eligible']);
        $this->assertSame('Event belum berstatus selesai.', $rows[$notCompleted->id]['reason']);
    }

    public function test_issue_certificate_is_idempotent_and_audits_issuance(): void
    {
        $organization = $this->makeOrganization(['name' => 'Nusantara Learning']);
        $admin = $this->makeUser($organization);
        $event = $this->completedEvent($organization, $admin, [
            'name' => 'Data Workshop 2026',
            'settings' => ['organizer' => 'Alya Putri'],
        ]);
        $registration = $this->makeRegistration($event);
        $registration->participant->update(['name' => 'Budi Santoso']);
        $this->checkIn($registration);

        Sanctum::actingAs($admin);
        $url = '/api/v1/organizations/'.$organization->slug.'/registrations/'.$registration->id.'/certificate';

        $first = $this->postJson($url);
        $first->assertOk()
            ->assertJsonPath('data.status', 'issued')
            ->assertJsonPath('data.participantName', 'Budi Santoso')
            ->assertJsonPath('data.eventName', 'Data Workshop 2026')
            ->assertJsonPath('data.organizationName', 'Nusantara Learning')
            ->assertJsonPath('data.organizerName', 'Alya Putri')
            ->assertJsonPath('data.registrationId', (string) $registration->id);
        $this->assertStringStartsWith('EC-', $first->json('data.certificateNumber'));
        $this->assertTrue(Str::isUuid($first->json('data.verificationCode')));

        $certificate = Certificate::query()->where('registration_id', $registration->id)->firstOrFail();
        $this->assertSame('issued', $certificate->status);
        $this->assertSame($admin->id, $certificate->issued_by);
        $this->assertNotNull($certificate->issued_at);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'actor_id' => $admin->id,
            'action' => 'certificate.issued',
            'subject_id' => $certificate->id,
        ]);

        $second = $this->postJson($url);
        $second->assertOk()
            ->assertJsonPath('data.id', (string) $certificate->id)
            ->assertJsonPath('data.certificateNumber', $certificate->certificate_number)
            ->assertJsonPath('data.verificationCode', $certificate->verification_code);

        $this->assertSame(1, Certificate::query()->where('registration_id', $registration->id)->count());
        $this->assertSame(1, \App\Models\V2\AuditLog::query()->where('action', 'certificate.issued')->count());
    }

    public function test_issue_certificate_activates_pending_record(): void
    {
        $organization = $this->makeOrganization();
        $organizer = $this->makeUser($organization, 'organizer');
        $event = $this->completedEvent($organization, $organizer);
        $registration = $this->makeRegistration($event);
        $this->checkIn($registration);
        $pending = $this->makeCertificate($registration, 'pending');

        Sanctum::actingAs($organizer);
        $response = $this->postJson('/api/v1/organizations/'.$organization->slug.'/registrations/'.$registration->id.'/certificate');

        $response->assertOk()
            ->assertJsonPath('data.id', (string) $pending->id)
            ->assertJsonPath('data.status', 'issued')
            ->assertJsonPath('data.certificateNumber', $pending->certificate_number);

        $this->assertSame(1, Certificate::query()->where('registration_id', $registration->id)->count());
        $this->assertNotNull($pending->fresh()->issued_at);
    }

    public function test_issue_rejects_ineligible_revoked_cross_tenant_and_unauthorized_requests(): void
    {
        $organizationA = $this->makeOrganization();
        $organizationB = $this->makeOrganization();
        $adminA = $this->makeUser($organizationA);
        $staffA = $this->makeUser($organizationA, 'staff');
        $adminB = $this->makeUser($organizationB);
        $event = $this->completedEvent($organizationA, $adminA);

        $noAttendance = $this->makeRegistration($event);
        $cancelled = $this->makeRegistration($event, ['status' => 'cancelled', 'cancelled_at' => now()]);
        $this->checkIn($cancelled);
        $waitlisted = $this->makeRegistration($event, ['status' => 'waitlisted']);
        $this->checkIn($waitlisted);
        $revokedRegistration = $this->makeRegistration($event);
        $this->checkIn($revokedRegistration);
        $this->makeCertificate($revokedRegistration, 'revoked');

        $published = $this->makeEvent($organizationA, $adminA);
        $notCompleted = $this->makeRegistration($published);
        $this->checkIn($notCompleted);

        $url = fn (Registration $registration, Organization $organization) => '/api/v1/organizations/'.$organization->slug.'/registrations/'.$registration->id.'/certificate';

        Sanctum::actingAs($adminA);
        $this->postJson($url($noAttendance, $organizationA))->assertStatus(409)->assertJsonPath('code', 'not_eligible');
        $this->postJson($url($cancelled, $organizationA))->assertStatus(409)->assertJsonPath('code', 'not_eligible');
        $this->postJson($url($waitlisted, $organizationA))->assertStatus(409)->assertJsonPath('code', 'not_eligible');
        $this->postJson($url($notCompleted, $organizationA))->assertStatus(409)->assertJsonPath('code', 'not_eligible');
        $this->postJson($url($revokedRegistration, $organizationA))->assertStatus(409)->assertJsonPath('code', 'certificate_revoked');
        $this->postJson('/api/v1/organizations/'.$organizationA->slug.'/registrations/999999/certificate')->assertStatus(404);
        $this->postJson($url($noAttendance, $organizationB))->assertStatus(404);

        Sanctum::actingAs($staffA);
        $this->postJson($url($noAttendance, $organizationA))->assertStatus(403);

        Sanctum::actingAs($adminB);
        $this->postJson($url($noAttendance, $organizationA))->assertStatus(404);

        $this->app['auth']->forgetGuards();
        $this->postJson($url($noAttendance, $organizationA))->assertStatus(401);

        $this->assertSame(1, Certificate::query()->where('organization_id', $organizationA->id)->count());
    }

    public function test_revoke_certificate_requires_reason_is_audited_and_blocks_repeat_and_pending(): void
    {
        $organization = $this->makeOrganization();
        $organizer = $this->makeUser($organization, 'organizer');
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->completedEvent($organization, $organizer);
        $registration = $this->makeRegistration($event);
        $this->checkIn($registration);
        $certificate = $this->makeCertificate($registration, 'issued');

        $pendingRegistration = $this->makeRegistration($event);
        $this->checkIn($pendingRegistration);
        $pending = $this->makeCertificate($pendingRegistration, 'pending');

        $url = '/api/v1/organizations/'.$organization->slug.'/certificates/'.$certificate->id.'/revoke';

        Sanctum::actingAs($staff);
        $this->postJson($url, ['reason' => 'Data peserta perlu dikoreksi'])->assertStatus(403);

        Sanctum::actingAs($organizer);
        $this->postJson($url, ['reason' => 'abc'])->assertStatus(422)->assertJsonValidationErrors(['reason']);
        $this->postJson($url, [])->assertStatus(422)->assertJsonValidationErrors(['reason']);

        $response = $this->postJson($url, ['reason' => 'Data peserta perlu dikoreksi']);
        $response->assertOk()
            ->assertJsonPath('data.status', 'revoked')
            ->assertJsonPath('data.revokedReason', 'Data peserta perlu dikoreksi');
        $this->assertNotNull($response->json('data.revokedAt'));

        $fresh = $certificate->fresh();
        $this->assertSame('revoked', $fresh->status);
        $this->assertSame('Data peserta perlu dikoreksi', $fresh->revoked_reason);
        $this->assertNotNull($fresh->revoked_at);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'actor_id' => $organizer->id,
            'action' => 'certificate.revoked',
            'subject_id' => $certificate->id,
        ]);

        $this->postJson($url, ['reason' => 'Alasan kedua yang valid'])->assertStatus(409)->assertJsonPath('code', 'already_revoked');
        $this->postJson('/api/v1/organizations/'.$organization->slug.'/certificates/'.$pending->id.'/revoke', [
            'reason' => 'Belum diterbitkan',
        ])->assertStatus(409)->assertJsonPath('code', 'not_issued');
        $this->postJson('/api/v1/organizations/'.$organization->slug.'/certificates/999999/revoke', [
            'reason' => 'Tidak ditemukan',
        ])->assertStatus(404);
    }

    public function test_pdf_download_returns_real_pdf_for_issued_and_blocks_revoked_and_pending(): void
    {
        $organization = $this->makeOrganization(['name' => 'Nusantara Learning']);
        $admin = $this->makeUser($organization);
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->completedEvent($organization, $admin, [
            'name' => 'Data Workshop 2026',
            'location' => 'Jakarta',
        ]);
        $registration = $this->makeRegistration($event);
        $registration->participant->update(['name' => 'Budi Santoso']);
        $this->checkIn($registration);
        $certificate = $this->makeCertificate($registration, 'issued');

        $revokedRegistration = $this->makeRegistration($event);
        $revoked = $this->makeCertificate($revokedRegistration, 'revoked');
        $pendingRegistration = $this->makeRegistration($event);
        $pending = $this->makeCertificate($pendingRegistration, 'pending');

        $base = '/api/v1/organizations/'.$organization->slug.'/certificates/';

        Sanctum::actingAs($staff);
        $response = $this->get($base.$certificate->id.'/pdf', ['Accept' => 'application/pdf']);

        $response->assertOk();
        $this->assertSame('application/pdf', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('inline; filename="certificate-'.$certificate->certificate_number.'.pdf"', (string) $response->headers->get('Content-Disposition'));
        $binary = $response->getContent();
        $this->assertStringStartsWith('%PDF-1.4', $binary);
        $this->assertStringContainsString('Budi Santoso', $binary);
        $this->assertStringContainsString('Data Workshop 2026', $binary);
        $this->assertStringContainsString($certificate->certificate_number, $binary);
        $this->assertStringContainsString('%%EOF', $binary);

        $this->getJson($base.$revoked->id.'/pdf')->assertStatus(409)->assertJsonPath('code', 'certificate_revoked');
        $this->getJson($base.$pending->id.'/pdf')->assertStatus(409)->assertJsonPath('code', 'certificate_not_issued');

        $otherOrganization = $this->makeOrganization();
        $otherAdmin = $this->makeUser($otherOrganization);
        Sanctum::actingAs($otherAdmin);
        $this->getJson($base.$certificate->id.'/pdf')->assertStatus(404);

        Sanctum::actingAs($staff);
        $this->getJson($base.'999999/pdf')->assertStatus(404);
    }

    public function test_public_verification_returns_minimal_payload_for_issued_and_revoked(): void
    {
        $organization = $this->makeOrganization(['name' => 'Nusantara Learning']);
        $admin = $this->makeUser($organization);
        $event = $this->completedEvent($organization, $admin, [
            'name' => 'Data Workshop 2026',
            'settings' => ['organizer' => 'Alya Putri'],
        ]);
        $registration = $this->makeRegistration($event);
        $registration->participant->update(['name' => 'Budi Santoso', 'email' => 'budi@example.test', 'email_normalized' => 'budi@example.test']);
        $issued = $this->makeCertificate($registration, 'issued');

        $response = $this->getJson('/api/v1/public/certificates/verify?code='.$issued->verification_code);

        $response->assertOk()
            ->assertJsonPath('data.status', 'issued')
            ->assertJsonPath('data.participantName', 'Budi Santoso')
            ->assertJsonPath('data.eventName', 'Data Workshop 2026')
            ->assertJsonPath('data.organizationName', 'Nusantara Learning')
            ->assertJsonPath('data.organizerName', 'Alya Putri')
            ->assertJsonPath('data.certificateNumber', $issued->certificate_number);

        $expectedKeys = [
            'status', 'participantName', 'eventName', 'organizationName', 'organizerName',
            'certificateNumber', 'eventStartsAt', 'eventEndsAt', 'issuedAt',
        ];
        $actualKeys = array_keys($response->json('data'));
        sort($expectedKeys);
        sort($actualKeys);
        $this->assertSame($expectedKeys, $actualKeys);
        $this->assertStringNotContainsString('budi@example.test', $response->getContent());
        $this->assertStringNotContainsString($issued->verification_code, $response->getContent());
        $this->assertStringNotContainsString($registration->public_code, $response->getContent());
        $this->assertStringNotContainsString('organizationId', $response->getContent());

        $issued->update(['status' => 'revoked', 'revoked_at' => now(), 'revoked_reason' => 'Data tidak valid']);
        $this->getJson('/api/v1/public/certificates/verify?code='.$issued->verification_code)
            ->assertOk()
            ->assertJsonPath('data.status', 'revoked');

        $pendingRegistration = $this->makeRegistration($event);
        $pending = $this->makeCertificate($pendingRegistration, 'pending');
        $this->getJson('/api/v1/public/certificates/verify?code='.$pending->verification_code)
            ->assertOk()
            ->assertJsonPath('data', null);

        $this->getJson('/api/v1/public/certificates/verify?code='.Str::uuid())
            ->assertOk()
            ->assertJsonPath('data', null);
        $this->getJson('/api/v1/public/certificates/verify?code=not-a-uuid')
            ->assertOk()
            ->assertJsonPath('data', null);
    }

    public function test_certificate_list_get_and_tenant_isolation(): void
    {
        $organizationA = $this->makeOrganization();
        $organizationB = $this->makeOrganization();
        $adminA = $this->makeUser($organizationA);
        $adminB = $this->makeUser($organizationB);
        $eventA = $this->completedEvent($organizationA, $adminA);
        $registrationA = $this->makeRegistration($eventA);
        $registrationA->participant->update(['name' => 'Budi Santoso']);
        $certificate = $this->makeCertificate($registrationA, 'issued');

        Sanctum::actingAs($adminA);
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/certificates')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', (string) $certificate->id);
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/certificates?search=Budi')
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/certificates?search=TidakAda')
            ->assertOk()
            ->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/certificates/'.$certificate->id)
            ->assertOk()
            ->assertJsonPath('data.id', (string) $certificate->id);

        Sanctum::actingAs($adminB);
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/certificates')->assertStatus(404);
        $this->getJson('/api/v1/organizations/'.$organizationB->slug.'/certificates/'.$certificate->id)->assertStatus(404);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/certificates')->assertStatus(401);
    }
}
