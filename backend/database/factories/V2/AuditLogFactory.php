<?php

namespace Database\Factories\V2;

use App\Models\V2\AuditLog;
use App\Models\V2\Organization;
use App\Models\V2\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<AuditLog> */
class AuditLogFactory extends Factory
{
    protected $model = AuditLog::class;

    public function definition(): array
    {
        return ['organization_id' => Organization::factory(), 'actor_id' => User::factory(), 'action' => 'demo.created', 'subject_type' => 'event', 'subject_id' => null, 'properties' => ['source' => 'factory'], 'ip_address' => '127.0.0.1', 'user_agent' => 'EventCert fixture', 'occurred_at' => now()];
    }
}
