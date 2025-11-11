<?php

namespace Database\Seeders;

use App\Models\Pengguna;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class PenggunaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Pengguna::create([
            'nama_pengguna' => 'Muhammad Aditya Pratama',
            'email_pengguna' => 'adit@example.com',
            'password' => bcrypt('adit123'),
        ]);

        Pengguna::create([
            'nama_pengguna' => 'Elok Faiqoh',
            'email_pengguna' => 'elok@example.com',
            'password' => bcrypt('elok123'),
        ]);
    }
}
