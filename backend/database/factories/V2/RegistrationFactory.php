<?php

namespace Database\Factories\V2;

use App\Models\V2\Event;
use App\Models\V2\Participant;
use App\Models\V2\Registration;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Registration> */
class RegistrationFactory extends Factory
{
    protected $model = Registration::class;

    public function definition(): array
    {
        $event = Event::factory()->create();
        $participant = Participant::factory()->create(['organization_id' => $event->organization_id]);

        return ['organization_id' => $event->organization_id, 'event_id' => $event->id, 'participant_id' => $participant->id, 'public_code' => (string) Str::uuid(), 'status' => 'registered', 'registered_at' => now()];
    }
}
