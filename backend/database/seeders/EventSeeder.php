<?php

namespace Database\Seeders;

use App\Models\Event;
use Illuminate\Database\Seeder;

class EventSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        // Asumsi User ID 1 (Admin) dan Template ID 1 & 2 sudah ada
        $userId = 1;
        $templateIdDefault = 1; // Template Sertifikat Default
        $templateIdPro = 2;     // Template Workshop Pro

        // --- EVENTS YANG AKAN DATANG (FUTURE) ---

        // 1. Webinar Utama (Milik User 1)
        Event::create([
            'user_id' => $userId,
            'template_id' => $templateIdDefault,
            'nama_event' => 'Webinar Laravel API Security',
            'deskripsi' => 'Webinar mendalam tentang pengamanan API menggunakan JWT/Sanctum dan pengujian API menggunakan Postman.',
            'tanggal' => now()->addDays(10)->format('Y-m-d'),
        ]);

        // 2. Workshop Intensif (Milik User 1)
        Event::create([
            'user_id' => $userId,
            'template_id' => $templateIdPro,
            'nama_event' => 'Workshop Frontend React & Tailwind CSS',
            'deskripsi' => 'Pelatihan intensif pembuatan UI modern yang responsif dan cepat menggunakan React.',
            'tanggal' => now()->addDays(20)->format('Y-m-d'),
        ]);

        // 3. Konferensi Besar (Milik User 1)
        Event::create([
            'user_id' => $userId,
            'template_id' => $templateIdDefault,
            'nama_event' => 'Konferensi Teknologi Data 2024',
            'deskripsi' => 'Acara tahunan membahas tren Big Data, AI, dan Machine Learning.',
            'tanggal' => now()->addMonths(2)->format('Y-m-d'),
        ]);


        // --- EVENTS YANG SUDAH BERLALU (PAST/ARCHIVE) ---

        // 4. Event Arsip (Untuk Uji Coba Rekap)
        Event::create([
            'user_id' => $userId,
            'template_id' => $templateIdDefault,
            'nama_event' => 'Bootcamp PHP Dasar 2023',
            'deskripsi' => 'Materi dasar pemrograman PHP dan konsep OOP.',
            'tanggal' => now()->subMonths(6)->format('Y-m-d'),
        ]);

        // 5. Event Arsip Lama
        Event::create([
            'user_id' => $userId,
            'template_id' => $templateIdPro,
            'nama_event' => 'Pelatihan Desain Grafis Sertifikat',
            'deskripsi' => 'Penggunaan software desain untuk membuat template sertifikat yang menarik.',
            'tanggal' => now()->subYear()->format('Y-m-d'),
        ]);


        // --- EVENT PENGGUNA LAIN (UNAUTHORIZED ACCESS TEST) ---

        // 6. Event Milik User ID 2 (seharusnya TIDAK bisa diakses oleh User 1)
        Event::create([
            'user_id' => 2,
            'template_id' => $templateIdDefault,
            'nama_event' => 'Event Private Pengguna Lain',
            'deskripsi' => 'Event ini seharusnya TIDAK muncul saat admin@eventcert.test login.',
            'tanggal' => now()->addDays(5)->format('Y-m-d'),
        ]);
    }
}
