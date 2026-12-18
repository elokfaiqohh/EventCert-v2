<?php

namespace Database\Seeders;

use App\Models\V2\AuditLog;
use App\Models\V2\Attendance;
use App\Models\V2\Certificate;
use App\Models\V2\CertificateTemplate;
use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\OrganizationInvitation;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\Participant;
use App\Models\V2\PlatformSetting;
use App\Models\V2\Registration;
use App\Models\V2\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class EventCertDevelopmentSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            User::factory()->create([
                'name' => 'Portfolio Platform Admin',
                'email' => 'platform-admin@example.test',
                'platform_role' => 'super_admin',
            ]);

            foreach ([
                ['name' => 'Nusantara Tech Community', 'slug' => 'nusantara-tech'],
                ['name' => 'Kreasi Digital Lab', 'slug' => 'kreasi-digital'],
            ] as $index => $organizationData) {
                $organization = Organization::query()->create($organizationData + [
                    'status' => 'active',
                    'timezone' => 'Asia/Jakarta',
                    'settings' => ['demo' => true],
                ]);
                $admin = User::factory()->create();
                $staff = User::factory()->create();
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

                $startsAt = now()->subDays(7)->startOfHour();
                $event = Event::query()->create([
                    'organization_id' => $organization->id,
                    'created_by' => $admin->id,
                    'name' => $index === 0 ? 'Jakarta Data Workshop' : 'Creative Community Meetup',
                    'slug' => $index === 0 ? 'jakarta-data-workshop' : 'creative-community-meetup',
                    'status' => 'completed',
                    'category' => 'Workshop',
                    'location' => $index === 0 ? 'GoWork Pacific Place' : 'Bandung Creative Hub',
                    'timezone' => 'Asia/Jakarta',
                    'summary' => 'Fictional local development event data.',
                    'starts_at' => $startsAt,
                    'ends_at' => $startsAt->copy()->addHours(4),
                    'registration_opens_at' => $startsAt->copy()->subDays(30),
                    'registration_closes_at' => $startsAt->copy()->subDay(),
                    'capacity' => 60,
                    'settings' => [],
                    'published_at' => $startsAt->copy()->subDays(31),
                ]);
                $template = CertificateTemplate::query()->create([
                    'organization_id' => $organization->id,
                    'created_by' => $admin->id,
                    'name' => 'Community Participation',
                    'status' => 'active',
                    'design' => ['accent' => '#2563eb', 'layout' => 'landscape'],
                    'placeholders' => ['participant_name', 'event_name', 'issued_at'],
                    'is_default' => true,
                ]);
                PlatformSetting::query()->firstOrCreate(
                    ['setting_key' => 'public_registration_enabled'],
                    ['value' => ['enabled' => true], 'updated_by' => $admin->id],
                );

                $participants = Participant::factory()->count(6)->create(['organization_id' => $organization->id]);
                foreach ($participants as $participantIndex => $participant) {
                    $registration = Registration::query()->create([
                        'organization_id' => $organization->id,
                        'event_id' => $event->id,
                        'participant_id' => $participant->id,
                        'public_code' => (string) Str::uuid(),
                        'status' => 'registered',
                        'registered_at' => $startsAt->copy()->subDays(5)->addMinutes($participantIndex),
                        'check_in_token' => (string) Str::uuid(),
                        'check_in_token_expires_at' => $startsAt->copy()->addHours(4),
                    ]);

                    if ($participantIndex < 3) {
                        Attendance::query()->create([
                            'organization_id' => $organization->id,
                            'registration_id' => $registration->id,
                            'checked_in_by' => $staff->id,
                            'checked_in_at' => $startsAt->copy()->addMinutes(10 + $participantIndex),
                            'method' => 'manual',
                        ]);
                    }

                    if ($participantIndex < 2) {
                        Certificate::query()->create([
                            'organization_id' => $organization->id,
                            'event_id' => $event->id,
                            'registration_id' => $registration->id,
                            'template_id' => $template->id,
                            'issued_by' => $admin->id,
                            'certificate_number' => sprintf('EC-%s-%05d', now()->format('Y'), ($index * 100) + $participantIndex + 1),
                            'verification_code' => (string) Str::uuid(),
                            'status' => 'issued',
                            'issued_at' => $startsAt->copy()->addHours(5),
                        ]);
                    }
                }

                OrganizationInvitation::query()->create([
                    'organization_id' => $organization->id,
                    'email' => 'invite+'.($index + 1).'@example.test',
                    'role' => 'organizer',
                    'token_hash' => hash('sha256', Str::random(48)),
                    'invited_by' => $admin->id,
                    'status' => 'pending',
                    'expires_at' => now()->addDays(7),
                ]);

                AuditLog::query()->create([
                    'organization_id' => $organization->id,
                    'actor_id' => $admin->id,
                    'action' => 'development.seeded',
                    'subject_type' => 'event',
                    'subject_id' => $event->id,
                    'properties' => ['fixture' => true],
                    'ip_address' => '127.0.0.1',
                    'user_agent' => 'EventCert development seeder',
                    'occurred_at' => now(),
                ]);
            }
        });
    }
}
