<?php

namespace Database\Seeders;

use App\Models\Peserta;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class PesertaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Peserta::create([
            'nama_peserta' => 'Andi Pratama',
            'email' => 'andi@example.com',
            'tanggal_daftar' => '2025-11-10 08:30:00',
            'event_id' => 1,
            'template_id' => 1,
        ]);

        Peserta::create([
            'nama_peserta' => 'Siti Rahmawati',
            'email' => 'siti@example.com',
            'tanggal_daftar' => '2025-11-11 09:15:00',
            'event_id' => 2,
            'template_id' => 2,
        ]);
    }
}
