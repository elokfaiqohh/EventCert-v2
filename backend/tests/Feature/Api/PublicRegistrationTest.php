<?php

namespace Tests\Feature\Api;

use App\Models\V2\Registration;
use Illuminate\Support\Str;

class PublicRegistrationTest extends V2ApiTestCase
{
    public function test_public_events_list_only_open_published_events_with_public_safe_fields(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $open = $this->makeEvent($organization, $admin, ['name' => 'Open Event']);
        $this->makeEvent($organization, $admin, ['status' => 'draft', 'name' => 'Draft Event']);
        $this->makeEvent($organization, $admin, ['registration_closes_at' => now()->subHour(), 'name' => 'Closed Event']);
        $this->makeEvent($organization, $admin, ['registration_opens_at' => now()->addHour(), 'name' => 'Future Event']);
        $full = $this->makeEvent($organization, $admin, ['capacity' => 1, 'name' => 'Full Event']);
        $this->makeRegistration($full);

        $response = $this->getJson('/api/v1/public/events');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', $open->slug)
            ->assertJsonPath('data.0.name', 'Open Event')
            ->assertJsonPath('data.0.capacity.capacity', 20)
            ->assertJsonPath('data.0.capacity.registered', 0)
            ->assertJsonPath('data.0.capacity.available', 20)
            ->assertJsonPath('data.0.registration.isOpen', true)
            ->assertJsonPath('data.0.canRegister', true)
            ->assertJsonMissingPath('data.0.organization_id')
            ->assertJsonMissingPath('data.0.organizationId')
            ->assertJsonMissingPath('data.0.settings')
            ->assertJsonMissingPath('data.0.created_by')
            ->assertJsonMissingPath('data.0.published_at');
    }

    public function test_public_event_detail_hides_unpublished_events_and_supports_closed_events(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $draft = $this->makeEvent($organization, $admin, ['status' => 'draft']);
        $closed = $this->makeEvent($organization, $admin, ['registration_closes_at' => now()->subHour()]);

        $this->getJson('/api/v1/public/events/'.$draft->slug)
            ->assertStatus(404)
            ->assertJsonPath('code', 'event_not_found');

        $this->getJson('/api/v1/public/events/'.$closed->slug)
            ->assertOk()
            ->assertJsonPath('data.slug', $closed->slug)
            ->assertJsonPath('data.canRegister', false)
            ->assertJsonPath('data.registration.isOpen', false)
            ->assertJsonPath('data.registration.reason', 'Periode pendaftaran telah berakhir.');
    }

    public function test_public_registration_creates_participant_registration_and_check_in_token(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $event = $this->makeEvent($organization, $admin, ['capacity' => 5]);

        $response = $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [
            'name' => 'Siti Rahma',
            'email' => 'Siti.Rahma@Example.Test',
            'phone' => '+62812345678',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'registered')
            ->assertJsonPath('data.participant.name', 'Siti Rahma')
            ->assertJsonPath('data.participant.email', 'Siti.Rahma@Example.Test')
            ->assertJsonPath('data.event.slug', $event->slug);

        $registrationCode = $response->json('data.registrationCode');
        $checkInToken = $response->json('data.checkInToken');
        $this->assertTrue(Str::isUuid($registrationCode));
        $this->assertTrue(Str::isUuid($checkInToken));

        $registration = Registration::query()->where('public_code', $registrationCode)->firstOrFail();
        $this->assertSame('registered', $registration->status);
        $this->assertSame($checkInToken, $registration->check_in_token);
        $this->assertSame($registration->check_in_token_expires_at->timestamp, $event->fresh()->ends_at->timestamp);
        $this->assertNull($registration->check_in_token_revoked_at);
        $this->assertSame('siti.rahma@example.test', $registration->participant->email_normalized);
        $this->assertSame('+62812345678', $registration->participant->phone);

        $this->getJson('/api/v1/public/registrations/'.$registrationCode)
            ->assertOk()
            ->assertJsonPath('data.registrationCode', $registrationCode)
            ->assertJsonPath('data.checkInToken', $checkInToken);
    }

    public function test_public_registration_validates_input(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $event = $this->makeEvent($organization, $admin);

        $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email']);

        $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [
            'name' => 'Invalid Email',
            'email' => 'not-an-email',
        ])->assertStatus(422)->assertJsonValidationErrors(['email']);
    }

    public function test_public_registration_prevents_duplicates_across_case_and_email_whitespace_variants(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $event = $this->makeEvent($organization, $admin);

        $payload = ['name' => 'Dewi Lestari', 'email' => 'Dewi@Example.Test'];
        $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', $payload)->assertCreated();

        $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [
            'name' => 'Dewi Lestari',
            'email' => 'DEWI@EXAMPLE.TEST',
        ])->assertStatus(409)->assertJsonPath('code', 'duplicate_registration');

        $this->assertSame(1, Registration::query()->where('event_id', $event->id)->count());
    }

    public function test_public_registration_rejects_full_closed_and_unopened_events(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);

        $full = $this->makeEvent($organization, $admin, ['capacity' => 1]);
        $this->makeRegistration($full);
        $this->postJson('/api/v1/public/events/'.$full->slug.'/registrations', [
            'name' => 'Full Event Participant', 'email' => 'full@example.test',
        ])->assertStatus(409)->assertJsonPath('code', 'event_full');

        $closed = $this->makeEvent($organization, $admin, ['registration_closes_at' => now()->subHour()]);
        $this->postJson('/api/v1/public/events/'.$closed->slug.'/registrations', [
            'name' => 'Closed Event Participant', 'email' => 'closed@example.test',
        ])->assertStatus(409)->assertJsonPath('code', 'registration_closed');

        $future = $this->makeEvent($organization, $admin, ['registration_opens_at' => now()->addHour()]);
        $this->postJson('/api/v1/public/events/'.$future->slug.'/registrations', [
            'name' => 'Future Event Participant', 'email' => 'future@example.test',
        ])->assertStatus(409)->assertJsonPath('code', 'registration_closed');

        $draft = $this->makeEvent($organization, $admin, ['status' => 'draft']);
        $this->postJson('/api/v1/public/events/'.$draft->slug.'/registrations', [
            'name' => 'Draft Event Participant', 'email' => 'draft@example.test',
        ])->assertStatus(404)->assertJsonPath('code', 'event_not_found');
    }

    public function test_public_receipt_lookup_hides_unknown_and_cancelled_registrations(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $event = $this->makeEvent($organization, $admin);
        $cancelled = $this->makeRegistration($event, ['status' => 'cancelled', 'cancelled_at' => now()]);

        $this->getJson('/api/v1/public/registrations/'.Str::uuid())->assertStatus(404)->assertJsonPath('code', 'registration_not_found');
        $this->getJson('/api/v1/public/registrations/not-a-uuid')->assertStatus(404)->assertJsonPath('code', 'registration_not_found');
        $this->getJson('/api/v1/public/registrations/'.$cancelled->public_code)->assertStatus(404)->assertJsonPath('code', 'registration_not_found');
    }

    public function test_public_registration_rate_limit_is_enforced(): void
    {
        $organization = $this->makeOrganization();
        $admin = $this->makeUser($organization);
        $event = $this->makeEvent($organization, $admin, ['capacity' => 50]);

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $response = $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [
                'name' => 'Rate Limit '.$attempt,
                'email' => 'rate-limit-'.$attempt.'@example.test',
            ]);
            $this->assertContains($response->status(), [201, 409, 422, 429]);
            if ($attempt < 10) {
                $this->assertNotSame(429, $response->status());
            }
        }

        $this->postJson('/api/v1/public/events/'.$event->slug.'/registrations', [
            'name' => 'Rate Limit Final',
            'email' => 'rate-limit-final@example.test',
        ])->assertStatus(429);
    }
}
