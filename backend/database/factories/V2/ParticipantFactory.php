<?php

namespace Database\Factories\V2;

use App\Models\V2\Organization;
use App\Models\V2\Participant;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Participant> */
class ParticipantFactory extends Factory
{
    protected $model = Participant::class;

    public function definition(): array
    {
        $email = fake()->unique()->safeEmail();

        return ['organization_id' => Organization::factory(), 'name' => fake()->name(), 'email' => $email, 'email_normalized' => mb_strtolower($email), 'phone' => fake()->optional()->phoneNumber(), 'metadata' => []];
    }
}
