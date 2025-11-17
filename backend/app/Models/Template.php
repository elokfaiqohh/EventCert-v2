<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Template extends Model
{
    use HasFactory;
    protected $fillable = [
        'nama', 'deskripsi', 'folder', 'nama_event', 'user_id',
    ];
    public function user() { return $this->belongsTo(User::class); }
}