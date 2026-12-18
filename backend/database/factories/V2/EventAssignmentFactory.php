<?php

namespace Database\Factories\V2;

use App\Models\V2\Event;
use App\Models\V2\EventAssignment;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<EventAssignment> */
class EventAssignmentFactory extends Factory
{
    protected $model = EventAssignment::class;

    public function definition(): array
    {
        $event = Event::factory()->create();
        $user = User::factory()->create();
        OrganizationMembership::factory()->create(['organization_id' => $event->organization_id, 'user_id' => $user->id]);

        return ['organization_id' => $event->organization_id, 'event_id' => $event->id, 'user_id' => $user->id, 'role' => 'staff'];
    }
}
