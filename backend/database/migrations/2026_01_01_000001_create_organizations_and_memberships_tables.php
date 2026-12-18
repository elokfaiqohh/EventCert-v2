<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 160);
            $table->string('slug', 100)->unique();
            $table->string('status', 20)->default('active');
            $table->string('timezone', 64)->default('Asia/Jakarta');
            $table->jsonb('settings')->nullable();
            $table->timestampsTz();
            $table->unique(['id', 'slug']);
        });

        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 160);
            $table->string('email', 254)->unique();
            $table->timestampTz('email_verified_at')->nullable();
            $table->string('password');
            $table->string('platform_role', 32)->nullable();
            $table->rememberToken();
            $table->timestampsTz();
        });

        Schema::create('organization_memberships', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role', 32);
            $table->string('status', 20)->default('active');
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('joined_at')->nullable();
            $table->timestampsTz();
            $table->unique(['organization_id', 'user_id']);
            $table->unique(['organization_id', 'id']);
            $table->index(['user_id', 'status']);
            $table->index('invited_by');
        });

        Schema::create('organization_invitations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('email', 254);
            $table->string('role', 32);
            $table->char('token_hash', 64);
            $table->foreignId('invited_by')->constrained('users')->restrictOnDelete();
            $table->string('status', 20)->default('pending');
            $table->timestampTz('expires_at');
            $table->timestampTz('accepted_at')->nullable();
            $table->timestampsTz();
            $table->unique(['organization_id', 'token_hash']);
            $table->index(['organization_id', 'email', 'status']);
            $table->index('invited_by');
        });

        Schema::create('platform_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('setting_key', 120)->unique();
            $table->jsonb('value');
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampsTz();
            $table->index('updated_by');
        });

        DB::statement("ALTER TABLE organizations ADD CONSTRAINT organizations_status_check CHECK (status IN ('active', 'suspended'))");
        DB::statement('CREATE UNIQUE INDEX users_email_case_insensitive_unique ON users (LOWER(email))');
        DB::statement("ALTER TABLE users ADD CONSTRAINT users_platform_role_check CHECK (platform_role IS NULL OR platform_role = 'super_admin')");
        DB::statement("ALTER TABLE organization_memberships ADD CONSTRAINT memberships_role_check CHECK (role IN ('org_admin', 'organizer', 'staff'))");
        DB::statement("ALTER TABLE organization_memberships ADD CONSTRAINT memberships_status_check CHECK (status IN ('active', 'suspended'))");
        DB::statement("ALTER TABLE organization_invitations ADD CONSTRAINT invitations_role_check CHECK (role IN ('org_admin', 'organizer', 'staff'))");
        DB::statement("ALTER TABLE organization_invitations ADD CONSTRAINT invitations_status_check CHECK (status IN ('pending', 'accepted', 'revoked', 'expired'))");
        DB::statement("ALTER TABLE organization_invitations ADD CONSTRAINT invitations_token_hash_check CHECK (token_hash ~ '^[a-f0-9]{64}$')");
        DB::statement("ALTER TABLE organization_invitations ADD CONSTRAINT invitations_acceptance_state_check CHECK ((status = 'accepted' AND accepted_at IS NOT NULL) OR (status <> 'accepted' AND accepted_at IS NULL))");
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_settings');
        Schema::dropIfExists('organization_invitations');
        Schema::dropIfExists('organization_memberships');
        Schema::dropIfExists('users');
        Schema::dropIfExists('organizations');
    }
};
