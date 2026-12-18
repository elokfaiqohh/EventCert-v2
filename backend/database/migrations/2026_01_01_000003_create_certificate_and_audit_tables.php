<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('certificate_templates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable();
            $table->string('name', 160);
            $table->string('status', 16)->default('active');
            $table->string('background_path')->nullable();
            $table->jsonb('design')->nullable();
            $table->jsonb('placeholders')->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestampsTz();
            $table->unique(['organization_id', 'id']);
            $table->unique(['organization_id', 'name']);
            $table->foreign(['organization_id', 'created_by'])
                ->references(['organization_id', 'user_id'])->on('organization_memberships')->restrictOnDelete();
            $table->index(['organization_id', 'status']);
            $table->index(['organization_id', 'created_by']);
        });

        Schema::create('certificates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->foreignId('event_id');
            $table->foreignId('registration_id');
            $table->foreignId('template_id')->nullable();
            $table->foreignId('issued_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('certificate_number', 64)->unique();
            $table->uuid('verification_code')->unique();
            $table->string('status', 16)->default('pending');
            $table->timestampTz('issued_at')->nullable();
            $table->timestampTz('revoked_at')->nullable();
            $table->string('revoked_reason', 500)->nullable();
            $table->string('file_path')->nullable();
            $table->timestampsTz();
            $table->unique(['organization_id', 'registration_id']);
            $table->foreign(['organization_id', 'event_id'])
                ->references(['organization_id', 'id'])->on('events')->cascadeOnDelete();
            $table->foreign(['organization_id', 'registration_id'])
                ->references(['organization_id', 'id'])->on('registrations')->cascadeOnDelete();
            $table->foreign(['organization_id', 'template_id'])
                ->references(['organization_id', 'id'])->on('certificate_templates')->restrictOnDelete();
            $table->index(['organization_id', 'status', 'issued_at']);
            $table->index(['organization_id', 'issued_by']);
        });

        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 120);
            $table->string('subject_type', 120)->nullable();
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->jsonb('properties')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestampTz('occurred_at')->useCurrent();
            $table->index(['organization_id', 'occurred_at']);
            $table->index(['subject_type', 'subject_id']);
            $table->index(['actor_id', 'occurred_at']);
        });

        DB::statement("ALTER TABLE certificate_templates ADD CONSTRAINT certificate_templates_status_check CHECK (status IN ('active', 'archived'))");
        DB::statement("ALTER TABLE certificates ADD CONSTRAINT certificates_status_check CHECK (status IN ('pending', 'issued', 'revoked'))");
        DB::statement("ALTER TABLE certificates ADD CONSTRAINT certificates_issued_state_check CHECK ((status = 'pending' AND issued_at IS NULL AND revoked_at IS NULL AND revoked_reason IS NULL) OR (status = 'issued' AND issued_at IS NOT NULL AND revoked_at IS NULL AND revoked_reason IS NULL) OR (status = 'revoked' AND issued_at IS NOT NULL AND revoked_at IS NOT NULL AND LENGTH(BTRIM(revoked_reason)) > 0))");
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('certificates');
        Schema::dropIfExists('certificate_templates');
    }
};
