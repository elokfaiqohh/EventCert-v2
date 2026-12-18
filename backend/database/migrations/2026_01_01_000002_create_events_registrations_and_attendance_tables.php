<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by');
            $table->string('name', 180);
            $table->string('slug', 180);
            $table->string('status', 20)->default('draft');
            $table->string('category', 80)->nullable();
            $table->string('location', 180)->nullable();
            $table->string('timezone', 64)->default('Asia/Jakarta');
            $table->text('summary')->nullable();
            $table->text('description')->nullable();
            $table->timestampTz('starts_at');
            $table->timestampTz('ends_at');
            $table->timestampTz('registration_opens_at')->nullable();
            $table->timestampTz('registration_closes_at')->nullable();
            $table->unsignedInteger('capacity');
            $table->jsonb('settings')->nullable();
            $table->timestampTz('published_at')->nullable();
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestampsTz();
            $table->unique(['organization_id', 'slug']);
            $table->unique(['organization_id', 'id']);
            $table->foreign(['organization_id', 'created_by'])
                ->references(['organization_id', 'user_id'])
                ->on('organization_memberships')->restrictOnDelete();
            $table->index(['organization_id', 'status', 'starts_at']);
            $table->index(['organization_id', 'registration_closes_at']);
            $table->index(['organization_id', 'created_by']);
        });

        Schema::create('event_assignments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('event_id');
            $table->foreignId('user_id');
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('role', 24)->default('staff');
            $table->timestampsTz();
            $table->unique(['organization_id', 'event_id', 'user_id']);
            $table->foreign(['organization_id', 'event_id'])
                ->references(['organization_id', 'id'])->on('events')->cascadeOnDelete();
            $table->foreign(['organization_id', 'user_id'])
                ->references(['organization_id', 'user_id'])->on('organization_memberships')->cascadeOnDelete();
            $table->index(['organization_id', 'user_id']);
            $table->index('assigned_by');
        });

        Schema::create('participants', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name', 180);
            $table->string('email', 254);
            $table->string('email_normalized', 254);
            $table->string('phone', 32)->nullable();
            $table->jsonb('metadata')->nullable();
            $table->timestampsTz();
            $table->unique(['organization_id', 'email_normalized']);
            $table->unique(['organization_id', 'id']);
            $table->index(['organization_id', 'name']);
        });

        Schema::create('registrations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('event_id');
            $table->foreignId('participant_id');
            $table->uuid('public_code')->unique();
            $table->string('status', 20)->default('registered');
            $table->timestampTz('registered_at')->useCurrent();
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestampsTz();
            $table->unique(['organization_id', 'event_id', 'participant_id']);
            $table->unique(['organization_id', 'id']);
            $table->foreign(['organization_id', 'event_id'])
                ->references(['organization_id', 'id'])->on('events')->cascadeOnDelete();
            $table->foreign(['organization_id', 'participant_id'])
                ->references(['organization_id', 'id'])->on('participants')->cascadeOnDelete();
            $table->index(['organization_id', 'status', 'registered_at']);
            $table->index(['organization_id', 'event_id', 'status']);
        });

        Schema::create('attendances', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('registration_id');
            $table->foreignId('checked_in_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('checked_in_at')->useCurrent();
            $table->string('method', 16)->default('manual');
            $table->timestampsTz();
            $table->unique(['organization_id', 'registration_id']);
            $table->foreign(['organization_id', 'registration_id'])
                ->references(['organization_id', 'id'])->on('registrations')->cascadeOnDelete();
            $table->index(['organization_id', 'checked_in_at']);
            $table->index('checked_in_by');
        });

        DB::statement("ALTER TABLE events ADD CONSTRAINT events_status_check CHECK (status IN ('draft', 'published', 'ongoing', 'completed', 'cancelled'))");
        DB::statement('ALTER TABLE events ADD CONSTRAINT events_valid_schedule_check CHECK (ends_at > starts_at AND capacity > 0 AND (registration_opens_at IS NULL OR registration_closes_at IS NULL OR registration_opens_at < registration_closes_at) AND (registration_closes_at IS NULL OR registration_closes_at <= starts_at))');
        DB::statement("ALTER TABLE event_assignments ADD CONSTRAINT event_assignments_role_check CHECK (role IN ('organizer', 'staff'))");
        DB::statement('ALTER TABLE participants ADD CONSTRAINT participants_email_normalized_check CHECK (email_normalized = LOWER(BTRIM(email)))');
        DB::statement("ALTER TABLE registrations ADD CONSTRAINT registrations_status_check CHECK (status IN ('registered', 'waitlisted', 'cancelled'))");
        DB::statement("ALTER TABLE registrations ADD CONSTRAINT registrations_cancellation_state_check CHECK ((status = 'cancelled' AND cancelled_at IS NOT NULL) OR (status <> 'cancelled' AND cancelled_at IS NULL))");
        DB::statement("ALTER TABLE attendances ADD CONSTRAINT attendances_method_check CHECK (method IN ('manual', 'qr'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('registrations');
        Schema::dropIfExists('participants');
        Schema::dropIfExists('event_assignments');
        Schema::dropIfExists('events');
    }
};
