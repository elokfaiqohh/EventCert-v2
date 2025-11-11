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
}
