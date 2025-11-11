<?php

namespace Database\Seeders;

use App\Models\Template;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TemplateSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Template::create([
            'nama_template' => 'Template Sertifikat Seminar',
            'deskripsi' => 'Desain template sertifikat untuk acara seminar teknologi.',
            'folder' => 'templates/seminar-tech',
            'user_id' => 1,
            'event_id' => 1,
        ]);

        Template::create([
            'nama_template' => 'Template Sertifikat Workshop',
            'deskripsi' => 'Template sertifikat untuk workshop AI & Machine Learning.',
            'folder' => 'templates/workshop-ai',
            'user_id' => 2,
            'event_id' => 2,
        ]);
    }
}
