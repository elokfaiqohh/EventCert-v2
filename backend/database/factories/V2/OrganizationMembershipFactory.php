<?php

namespace Database\Factories\V2;

use App\Models\V2\Organization;
use App\Models\V2\OrganizationMembership;
use App\Models\V2\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<OrganizationMembership> */
class OrganizationMembershipFactory extends Factory
{
    protected $model = OrganizationMembership::class;

    public function definition(): array
    {
        return ['organization_id' => Organization::factory(), 'user_id' => User::factory(), 'role' => 'organizer', 'status' => 'active', 'joined_at' => now()];
    }
}
