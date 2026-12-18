<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Certificate extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'event_id', 'registration_id', 'template_id', 'issued_by', 'certificate_number', 'verification_code', 'status', 'issued_at', 'revoked_at', 'revoked_reason', 'file_path'];

    protected function casts(): array { return ['issued_at' => 'immutable_datetime', 'revoked_at' => 'immutable_datetime']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function event(): BelongsTo { return $this->belongsTo(Event::class); }
    public function registration(): BelongsTo { return $this->belongsTo(Registration::class); }
    public function template(): BelongsTo { return $this->belongsTo(CertificateTemplate::class, 'template_id'); }
    public function issuer(): BelongsTo { return $this->belongsTo(User::class, 'issued_by'); }
}
