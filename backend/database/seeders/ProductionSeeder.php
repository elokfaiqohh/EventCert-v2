<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/** Production intentionally starts without demo organizations, users, or certificates. */
class ProductionSeeder extends Seeder
{
    public function run(): void
    {
        // Production data should be provisioned through an authorized setup workflow.
    }
}
