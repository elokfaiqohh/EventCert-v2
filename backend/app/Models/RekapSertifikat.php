<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RekapSertifikat extends Model
{
    use HasFactory;
    protected $fillable = [
        'id_template', 'id_user', 'nama_peserta', 'id_event', 'nama_event',
    ];

    // Relasi: Milik 1 User
    public function user() {
        return $this->belongsTo(User::class, 'id_user');
    }
    // Relasi: Milik 1 Event
    public function event() {
        return $this->belongsTo(Event::class, 'id_event');
    }
    // Relasi: Milik 1 Template
    public function template() {
        return $this->belongsTo(Template::class, 'id_template');
    }
}