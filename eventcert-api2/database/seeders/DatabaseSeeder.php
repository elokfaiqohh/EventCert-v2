<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            PenggunaSeeder::class,
            EventSeeder::class,
            TemplateSeeder::class,
            PesertaSeeder::class,
            RekapPesertaSeeder::class,
            RekapSertifikatSeeder::class,
            UserSeeder::class,
        ]);
    }
}
