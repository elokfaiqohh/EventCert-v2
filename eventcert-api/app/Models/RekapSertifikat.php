<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RekapSertifikat extends Model
{
    protected $table = 'rekap_sertifikat';

    protected $fillable = [
        'template_id',
        'peserta_id',
        'nama_peserta',
        'event_id',
        'nama_event'
    ];
}
