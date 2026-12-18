<?php

namespace App\Models\V2;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CertificateTemplate extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'created_by', 'name', 'status', 'background_path', 'design', 'placeholders', 'is_default'];

    protected function casts(): array { return ['design' => 'array', 'placeholders' => 'array', 'is_default' => 'boolean']; }

    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
    public function certificates(): HasMany { return $this->hasMany(Certificate::class, 'template_id'); }
}
