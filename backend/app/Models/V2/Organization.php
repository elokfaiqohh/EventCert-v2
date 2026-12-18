<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Organization extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'slug', 'status', 'timezone', 'settings'];

    protected function casts(): array
    {
        return ['settings' => 'array'];
    }

    public function memberships(): HasMany { return $this->hasMany(OrganizationMembership::class); }
    public function users(): BelongsToMany { return $this->belongsToMany(User::class, 'organization_memberships')->withPivot(['id', 'role', 'status', 'joined_at'])->withTimestamps(); }
    public function events(): HasMany { return $this->hasMany(Event::class); }
    public function participants(): HasMany { return $this->hasMany(Participant::class); }
    public function registrations(): HasMany { return $this->hasMany(Registration::class); }
    public function certificates(): HasMany { return $this->hasMany(Certificate::class); }
    public function invitations(): HasMany { return $this->hasMany(OrganizationInvitation::class); }
}
