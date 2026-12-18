<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrganizationInvitation extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'email', 'role', 'token_hash', 'invited_by', 'status', 'expires_at', 'accepted_at'];

    protected function casts(): array { return ['expires_at' => 'immutable_datetime', 'accepted_at' => 'immutable_datetime']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function inviter(): BelongsTo { return $this->belongsTo(User::class, 'invited_by'); }
}
