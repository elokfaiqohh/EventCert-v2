<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    use HasFactory;
    protected $fillable = [
        'nama_event', 'deskripsi', 'tanggal', 'user_id', 'template_id',
    ];
    public function user() { return $this->belongsTo(User::class); }
    public function template() { return $this->belongsTo(Template::class); }
}