<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'registration_id', 'checked_in_by', 'checked_in_at', 'method'];

    protected function casts(): array { return ['checked_in_at' => 'immutable_datetime']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function registration(): BelongsTo { return $this->belongsTo(Registration::class); }
    public function checkedInBy(): BelongsTo { return $this->belongsTo(User::class, 'checked_in_by'); }
}
