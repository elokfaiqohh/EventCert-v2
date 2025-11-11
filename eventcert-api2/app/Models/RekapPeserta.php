<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RekapPeserta extends Model
{
    protected $table = 'rekap_pesertas';

    protected $fillable = [
        'event_id',
        'peserta_id',
        'status_lulus'
    ];
}
