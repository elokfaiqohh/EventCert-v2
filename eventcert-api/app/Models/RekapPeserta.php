<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RekapPeserta extends Model
{
    protected $table = 'rekap_peserta';

    protected $fillable = [
        'event_id',
        'nama_event',
        'peserta_id',
        'nama_peserta',
        'status_lulus'
    ];
}
