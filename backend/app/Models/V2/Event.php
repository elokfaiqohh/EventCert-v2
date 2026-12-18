<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'created_by', 'name', 'slug', 'status', 'category', 'location', 'timezone', 'summary', 'description', 'starts_at', 'ends_at', 'registration_opens_at', 'registration_closes_at', 'capacity', 'settings', 'published_at', 'cancelled_at'];

    protected function casts(): array
    {
        return ['starts_at' => 'immutable_datetime', 'ends_at' => 'immutable_datetime', 'registration_opens_at' => 'immutable_datetime', 'registration_closes_at' => 'immutable_datetime', 'published_at' => 'immutable_datetime', 'cancelled_at' => 'immutable_datetime', 'settings' => 'array'];
    }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
    public function assignments(): HasMany { return $this->hasMany(EventAssignment::class); }
    public function registrations(): HasMany { return $this->hasMany(Registration::class); }
    public function participants(): BelongsToMany { return $this->belongsToMany(Participant::class, 'registrations')->withPivot(['id', 'status', 'registered_at'])->withTimestamps(); }
    public function certificateTemplates(): HasMany { return $this->hasMany(CertificateTemplate::class); }
    public function certificates(): HasMany { return $this->hasMany(Certificate::class); }
}
