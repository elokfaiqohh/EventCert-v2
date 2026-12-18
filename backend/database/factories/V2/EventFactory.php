<?php

namespace Database\Factories\V2;

use App\Models\V2\Event;
use App\Models\V2\Organization;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Event> */
class EventFactory extends Factory
{
    protected $model = Event::class;

    public function definition(): array
    {
        $organization = Organization::factory()->create();
        $user = User::factory()->create();
        OrganizationMembership::factory()->create(['organization_id' => $organization->id, 'user_id' => $user->id, 'role' => 'org_admin']);
        $start = now()->addDays(30)->startOfHour();

        return ['organization_id' => $organization->id, 'created_by' => $user->id, 'name' => fake()->sentence(4), 'slug' => Str::slug(fake()->unique()->sentence(3)), 'status' => 'draft', 'category' => fake()->randomElement(['Conference', 'Workshop', 'Seminar']), 'location' => fake()->city(), 'timezone' => 'Asia/Jakarta', 'summary' => fake()->sentence(), 'description' => fake()->paragraph(), 'starts_at' => $start, 'ends_at' => $start->copy()->addHours(4), 'registration_opens_at' => now(), 'registration_closes_at' => $start->copy()->subDay(), 'capacity' => fake()->numberBetween(20, 300), 'settings' => []];
    }
}
