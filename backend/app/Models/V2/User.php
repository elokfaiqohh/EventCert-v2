<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'users';

    protected $fillable = ['name', 'email', 'password', 'email_verified_at', 'platform_role'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['email_verified_at' => 'immutable_datetime', 'password' => 'hashed'];
    }

    protected static function newFactory(): \Database\Factories\V2\UserFactory
    {
        return \Database\Factories\V2\UserFactory::new();
    }

    public function organizations(): BelongsToMany { return $this->belongsToMany(Organization::class, 'organization_memberships')->withPivot(['id', 'role', 'status', 'joined_at'])->withTimestamps(); }
    public function memberships(): HasMany { return $this->hasMany(OrganizationMembership::class); }
    public function assignedEvents(): BelongsToMany { return $this->belongsToMany(Event::class, 'event_assignments')->withPivot(['organization_id', 'role', 'assigned_by'])->withTimestamps(); }
}
