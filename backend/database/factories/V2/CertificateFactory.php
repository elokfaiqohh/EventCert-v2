<?php

namespace Database\Factories\V2;

use App\Models\V2\Certificate;
use App\Models\V2\CertificateTemplate;
use App\Models\V2\Registration;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Certificate> */
class CertificateFactory extends Factory
{
    protected $model = Certificate::class;

    public function definition(): array
    {
        $registration = Registration::factory()->create();
        $template = CertificateTemplate::factory()->create(['organization_id' => $registration->organization_id]);

        return ['organization_id' => $registration->organization_id, 'event_id' => $registration->event_id, 'registration_id' => $registration->id, 'template_id' => $template->id, 'certificate_number' => 'EC-'.strtoupper(Str::random(16)), 'verification_code' => (string) Str::uuid(), 'status' => 'pending'];
    }

    public function issued(): static
    {
        return $this->state(fn () => ['status' => 'issued', 'issued_at' => now()]);
    }

    public function revoked(): static
    {
        return $this->state(fn () => ['status' => 'revoked', 'issued_at' => now(), 'revoked_at' => now(), 'revoked_reason' => 'Fictional development fixture']);
    }
}
