<?php

namespace Database\Seeders;

use App\Models\RekapSertifikat;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class RekapSertifikatSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        RekapSertifikat::create([
            'template_id' => 1,
            'peserta_id' => 1,
            'event_id' => 1,
        ]);

        RekapSertifikat::create([
            'template_id' => 2,
            'peserta_id' => 2,
            'event_id' => 2,
        ]);
    }
}
