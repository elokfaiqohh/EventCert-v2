<?php

namespace Database\Factories\V2;

use App\Models\V2\Organization;
use App\Models\V2\OrganizationInvitation;
use App\Models\V2\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<OrganizationInvitation> */
class OrganizationInvitationFactory extends Factory
{
    protected $model = OrganizationInvitation::class;

    public function definition(): array
    {
        return ['organization_id' => Organization::factory(), 'email' => fake()->unique()->safeEmail(), 'role' => 'staff', 'token_hash' => hash('sha256', Str::random(48)), 'invited_by' => User::factory(), 'status' => 'pending', 'expires_at' => now()->addDays(7)];
    }
}
