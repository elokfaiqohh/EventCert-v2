<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RekapPeserta extends Model
{
    use HasFactory;
    protected $fillable = [
        'id_event', 'nama_event', 'id_peserta', 'nama_peserta', 'status_lulus',
    ];

    // Relasi: Milik 1 Event
    public function event() {
        return $this->belongsTo(Event::class, 'id_event');
    }
    // Relasi: Milik 1 Peserta
    public function peserta() {
        return $this->belongsTo(Peserta::class, 'id_peserta');
    }
}