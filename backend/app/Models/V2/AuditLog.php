<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = ['organization_id', 'actor_id', 'action', 'subject_type', 'subject_id', 'properties', 'ip_address', 'user_agent', 'occurred_at'];

    protected function casts(): array { return ['properties' => 'array', 'occurred_at' => 'immutable_datetime']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function actor(): BelongsTo { return $this->belongsTo(User::class, 'actor_id'); }
}
