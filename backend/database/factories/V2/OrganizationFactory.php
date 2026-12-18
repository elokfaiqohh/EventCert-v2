<?php

namespace Database\Factories\V2;

use App\Models\V2\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Organization> */
class OrganizationFactory extends Factory
{
    protected $model = Organization::class;

    public function definition(): array
    {
        $name = fake()->unique()->company().' Community';

        return ['name' => $name, 'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)), 'status' => 'active', 'timezone' => 'Asia/Jakarta', 'settings' => []];
    }
}
