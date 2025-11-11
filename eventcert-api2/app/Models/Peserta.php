<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Peserta extends Model
{
    protected $table = 'pesertas';

    protected $fillable = [
        'nama_peserta',
        'email',
        'tanggal_daftar',
        'event_id',
        'template_id'
    ];
}
