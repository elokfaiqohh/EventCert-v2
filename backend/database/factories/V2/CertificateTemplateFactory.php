<?php

namespace Database\Factories\V2;

use App\Models\V2\CertificateTemplate;
use App\Models\V2\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<CertificateTemplate> */
class CertificateTemplateFactory extends Factory
{
    protected $model = CertificateTemplate::class;

    public function definition(): array
    {
        return ['organization_id' => Organization::factory(), 'name' => fake()->unique()->words(3, true), 'status' => 'active', 'design' => ['accent' => '#1d4ed8'], 'placeholders' => ['participant_name', 'event_name'], 'is_default' => false];
    }
}
