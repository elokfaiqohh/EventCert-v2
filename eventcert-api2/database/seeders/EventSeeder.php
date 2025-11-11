<?php

namespace Database\Seeders;

use App\Models\Event;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EventSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Event::create([
            'nama_event' => 'Seminar Teknologi Informasi 2025',
            'deskripsi' => 'Seminar ini membahas perkembangan terbaru dalam bidang teknologi informasi dan inovasi digital.',
            'tanggal' => '2025-12-15',
            'stock' => 100,
            'user_id' => 1,
            'template_id' => 1,
        ]);

        Event::create([
            'nama_event' => 'Workshop AI & Machine Learning',
            'deskripsi' => 'Pelatihan intensif mengenai implementasi AI dan Machine Learning untuk pengembangan aplikasi modern.',
            'tanggal' => '2025-12-20',
            'stock' => 50,
            'user_id' => 2,
            'template_id' => 2,
        ]);
    }
}
