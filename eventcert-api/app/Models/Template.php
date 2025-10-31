<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Template extends Model
{
    protected $table = 'templates';

    protected $fillable = [
        'nama_template',
        'deskripsi',
        'folder',
        'user_id',
        'event_id',
    ];

    /**
     * Relasi ke model Pengguna (pembuat template)
     */
    public function pengguna()
    {
        return $this->belongsTo(Pengguna::class, 'user_id');
    }

    /**
     * Relasi ke model Event
     */
    public function event()
    {
        return $this->belongsTo(Event::class, 'event_id');
    }

    /**
     * Relasi ke Peserta (jika peserta menggunakan template ini)
     */
    public function peserta()
    {
        return $this->hasMany(Peserta::class, 'template_id');
    }
}
