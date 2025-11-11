<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RekapSertifikat extends Model
{
    protected $table = 'rekap_sertifikats';

    protected $fillable = [
        'template_id',
        'peserta_id',
        'event_id'
    ];
}
