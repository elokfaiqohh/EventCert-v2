<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Peserta extends Model
{
    use HasFactory;
    protected $fillable = [
        'nama', 'email', 'tanggal_daftar', 'id_webinar', 'id_sertifikat', 'status',
    ];
    public function event() { return $this->belongsTo(Event::class, 'id_webinar'); }
}