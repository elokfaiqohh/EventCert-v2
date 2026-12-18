<?php

namespace Database\Factories\V2;

use App\Models\V2\Attendance;
use App\Models\V2\Registration;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Attendance> */
class AttendanceFactory extends Factory
{
    protected $model = Attendance::class;

    public function definition(): array
    {
        $registration = Registration::factory()->create();

        return ['organization_id' => $registration->organization_id, 'registration_id' => $registration->id, 'checked_in_at' => now(), 'method' => 'manual'];
    }
}
