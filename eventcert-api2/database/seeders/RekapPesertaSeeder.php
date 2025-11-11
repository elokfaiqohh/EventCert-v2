<?php

namespace Database\Seeders;

use App\Models\RekapPeserta;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class RekapPesertaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        RekapPeserta::create([
            'event_id' => 1,
            'peserta_id' => 1,
            'status_lulus' => true,
        ]);

        RekapPeserta::create([
            'event_id' => 2,
            'peserta_id' => 2,
            'status_lulus' => false,
        ]);
    }
}
