<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Registration extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'event_id', 'participant_id', 'public_code', 'status', 'registered_at', 'cancelled_at', 'check_in_token', 'check_in_token_expires_at', 'check_in_token_revoked_at'];

    protected function casts(): array { return ['registered_at' => 'immutable_datetime', 'cancelled_at' => 'immutable_datetime', 'check_in_token_expires_at' => 'immutable_datetime', 'check_in_token_revoked_at' => 'immutable_datetime']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
    public function participant(): BelongsTo { return $this->belongsTo(Participant::class); }
    public function attendance(): HasOne { return $this->hasOne(Attendance::class); }
    public function certificate(): HasOne { return $this->hasOne(Certificate::class); }
}

