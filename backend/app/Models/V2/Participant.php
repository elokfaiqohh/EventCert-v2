<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Participant extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'name', 'email', 'email_normalized', 'phone', 'metadata'];

    protected function casts(): array { return ['metadata' => 'array']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function registrations(): HasMany { return $this->hasMany(Registration::class); }
    public function certificates(): HasMany { return $this->hasManyThrough(Certificate::class, Registration::class); }
}
