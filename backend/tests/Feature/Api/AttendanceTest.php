<?php

namespace Tests\Feature\Api;

use App\Models\V2\Attendance;
use App\Models\V2\AuditLog;
use Laravel\Sanctum\Sanctum;

class AttendanceTest extends V2ApiTestCase
{
    public function test_attendance_list_returns_participant_rows_with_timestamp_and_search(): void
    {
        $organization = $this->makeOrganization();
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->makeEvent($organization, $staff);
        $checkedIn = $this->makeRegistration($event);
        $attendance = $this->checkIn($checkedIn, ['method' => 'qr']);
        $notCheckedIn = $this->makeRegistration($event);

        Sanctum::actingAs($staff);

        $response = $this->getJson('/api/v1/organizations/'.$organization->slug.'/events/'.$event->id.'/attendance');

        $response->assertOk()->assertJsonCount(2, 'data');
        $rows = collect($response->json('data'))->keyBy('registrationId');
        $this->assertSame('checked_in', $rows[$checkedIn->id]['attendanceStatus']);
        $this->assertSame('qr', $rows[$checkedIn->id]['checkInMethod']);
        $this->assertNotNull($rows[$checkedIn->id]['checkedInAt']);
        $this->assertSame('not_checked_in', $rows[$notCheckedIn->id]['attendanceStatus']);
        $this->assertNull($rows[$notCheckedIn->id]['checkedInAt']);
        $this->assertSame($organization->slug, $rows[$checkedIn->id]['organizationId']);

        $this->getJson('/api/v1/organizations/'.$organization->slug.'/events/'.$event->id.'/attendance?search='.urlencode($checkedIn->participant->name))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.registrationId', (string) $checkedIn->id);

        $this->getJson('/api/v1/organizations/'.$organization->slug.'/events/'.$event->id.'/attendance?search=no-such-person')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->assertSame($attendance->id, Attendance::query()->where('registration_id', $checkedIn->id)->value('id'));
    }

    public function test_check_in_credential_requires_active_registration_and_regenerates_inactive_tokens(): void
    {
        $organization = $this->makeOrganization();
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->makeEvent($organization, $staff);
        $registration = $this->makeRegistration($event, [
            'check_in_token' => null,
            'check_in_token_expires_at' => null,
        ]);
        $cancelled = $this->makeRegistration($event, ['status' => 'cancelled', 'cancelled_at' => now()]);

        Sanctum::actingAs($staff);

        $response = $this->getJson('/api/v1/organizations/'.$organization->slug.'/registrations/'.$registration->id.'/check-in-credential');

        $response->assertOk()
            ->assertJsonPath('data.registrationId', (string) $registration->id)
            ->assertJsonPath('data.eventId', (string) $event->id);
        $this->assertNotEmpty($response->json('data.token'));
        $this->assertNotEmpty($response->json('data.expiresAt'));

        $this->getJson('/api/v1/organizations/'.$organization->slug.'/registrations/'.$cancelled->id.'/check-in-credential')
            ->assertStatus(409)
            ->assertJsonPath('code', 'registration_not_active');
    }

    public function test_qr_check_in_is_idempotent_and_creates_audit_log(): void
    {
        $organization = $this->makeOrganization();
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->makeEvent($organization, $staff);
        $registration = $this->makeRegistration($event);

        Sanctum::actingAs($staff);

        $url = '/api/v1/organizations/'.$organization->slug.'/events/'.$event->id.'/attendance/check-in';
        $first = $this->postJson($url, ['token' => $registration->check_in_token, 'method' => 'qr']);

        $first->assertOk()
            ->assertJsonPath('data.outcome', 'checked_in')
            ->assertJsonPath('data.attendance.method', 'qr')
            ->assertJsonPath('data.participant.attendanceStatus', 'checked_in')
            ->assertJsonPath('data.participant.registrationId', (string) $registration->id);

        $attendance = Attendance::query()->where('registration_id', $registration->id)->firstOrFail();
        $this->assertSame($staff->id, $attendance->checked_in_by);
        $this->assertSame('qr', $attendance->method);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'actor_id' => $staff->id,
            'action' => 'attendance.checked_in',
            'subject_id' => $attendance->id,
        ]);

        $second = $this->postJson($url, ['token' => $registration->check_in_token, 'method' => 'qr']);
        $second->assertOk()->assertJsonPath('data.outcome', 'already_checked_in');
        $this->assertSame(1, Attendance::query()->where('registration_id', $registration->id)->count());
        $this->assertSame(1, AuditLog::query()->where('action', 'attendance.checked_in')->count());
    }

    public function test_qr_check_in_reports_invalid_wrong_event_cancelled_and_not_eligible_outcomes(): void
    {
        $organization = $this->makeOrganization();
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->makeEvent($organization, $staff);
        $otherEvent = $this->makeEvent($organization, $staff);

        $cancelled = $this->makeRegistration($event, ['status' => 'cancelled', 'cancelled_at' => now()]);
        $waitlisted = $this->makeRegistration($event, ['status' => 'waitlisted']);
        $expired = $this->makeRegistration($event, ['check_in_token_expires_at' => now()->subMinute()]);
        $revoked = $this->makeRegistration($event, ['check_in_token_revoked_at' => now()]);
        $noToken = $this->makeRegistration($event, ['check_in_token' => null]);
        $otherEventRegistration = $this->makeRegistration($otherEvent);

        Sanctum::actingAs($staff);
        $url = '/api/v1/organizations/'.$organization->slug.'/events/'.$event->id.'/attendance/check-in';

        $this->postJson($url, ['token' => 'not-a-uuid'])->assertOk()->assertJsonPath('data.outcome', 'invalid_token');
        $this->postJson($url, ['token' => (string) \Illuminate\Support\Str::uuid()])->assertOk()->assertJsonPath('data.outcome', 'invalid_token');
        $this->postJson($url, ['token' => $otherEventRegistration->check_in_token])->assertOk()->assertJsonPath('data.outcome', 'wrong_event');
        $this->postJson($url, ['token' => $cancelled->check_in_token])->assertOk()->assertJsonPath('data.outcome', 'cancelled');
        $this->postJson($url, ['token' => $waitlisted->check_in_token])->assertOk()->assertJsonPath('data.outcome', 'not_eligible');
        $this->postJson($url, ['token' => $expired->check_in_token])->assertOk()->assertJsonPath('data.outcome', 'not_eligible');
        $this->postJson($url, ['token' => $revoked->check_in_token])->assertOk()->assertJsonPath('data.outcome', 'not_eligible');
        $this->postJson($url, ['token' => $noToken->check_in_token ?? (string) \Illuminate\Support\Str::uuid()])->assertOk()->assertJsonPath('data.outcome', 'invalid_token');

        $this->assertSame(0, Attendance::query()->where('organization_id', $organization->id)->count());

        $this->postJson($url, [])->assertStatus(422)->assertJsonValidationErrors(['token']);
    }

    public function test_manual_check_in_uses_registration_code_and_matches_event_scope(): void
    {
        $organization = $this->makeOrganization();
        $staff = $this->makeUser($organization, 'staff');
        $event = $this->makeEvent($organization, $staff);
        $otherEvent = $this->makeEvent($organization, $staff);
        $registration = $this->makeRegistration($event);
        $otherRegistration = $this->makeRegistration($otherEvent);
        $cancelled = $this->makeRegistration($event, ['status' => 'cancelled', 'cancelled_at' => now()]);

        Sanctum::actingAs($staff);
        $url = '/api/v1/organizations/'.$organization->slug.'/events/'.$event->id.'/attendance/manual-check-in';

        $this->postJson($url, ['registration_code' => $registration->public_code])
            ->assertOk()
            ->assertJsonPath('data.outcome', 'checked_in')
            ->assertJsonPath('data.attendance.method', 'manual');

        $this->postJson($url, ['registration_code' => $registration->public_code])
            ->assertOk()
            ->assertJsonPath('data.outcome', 'already_checked_in');

        $this->postJson($url, ['registration_code' => 'not-a-uuid'])->assertOk()->assertJsonPath('data.outcome', 'invalid_token');
        $this->postJson($url, ['registration_code' => (string) \Illuminate\Support\Str::uuid()])->assertOk()->assertJsonPath('data.outcome', 'invalid_token');
        $this->postJson($url, ['registration_code' => $otherRegistration->public_code])->assertOk()->assertJsonPath('data.outcome', 'wrong_event');
        $this->postJson($url, ['registration_code' => $cancelled->public_code])->assertOk()->assertJsonPath('data.outcome', 'cancelled');

        $this->assertSame(1, Attendance::query()->where('organization_id', $organization->id)->count());
    }

    public function test_attendance_endpoints_require_authentication_and_membership_and_are_tenant_scoped(): void
    {
        $organizationA = $this->makeOrganization();
        $organizationB = $this->makeOrganization();
        $adminA = $this->makeUser($organizationA);
        $staffA = $this->makeUser($organizationA, 'staff');
        $staffB = $this->makeUser($organizationB, 'staff');
        $eventA = $this->makeEvent($organizationA, $adminA);
        $eventB = $this->makeEvent($organizationB, $this->makeUser($organizationB));
        $registrationA = $this->makeRegistration($eventA);

        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/events/'.$eventA->id.'/attendance')->assertStatus(401);
        $this->postJson('/api/v1/organizations/'.$organizationA->slug.'/events/'.$eventA->id.'/attendance/check-in', [
            'token' => $registrationA->check_in_token,
        ])->assertStatus(401);

        Sanctum::actingAs($staffB);
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/events/'.$eventA->id.'/attendance')->assertStatus(404);
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/registrations/'.$registrationA->id.'/check-in-credential')->assertStatus(404);

        Sanctum::actingAs($staffA);
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/events/'.$eventB->id.'/attendance')->assertStatus(404);
        $this->postJson('/api/v1/organizations/'.$organizationA->slug.'/events/'.$eventA->id.'/attendance/check-in', [
            'token' => $registrationA->check_in_token,
        ])->assertOk()->assertJsonPath('data.outcome', 'checked_in');
        $this->getJson('/api/v1/organizations/'.$organizationA->slug.'/events/'.$eventA->id.'/attendance')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }
}
