<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('registrations', function (Blueprint $table): void {
            $table->uuid('check_in_token')->nullable()->unique();
            $table->timestampTz('check_in_token_expires_at')->nullable();
            $table->timestampTz('check_in_token_revoked_at')->nullable();
        });

        // Backfill existing registrations with an unguessable token. The token
        // expires at the event end so a receipt cannot be used indefinitely.
        DB::statement('
            UPDATE registrations
            SET check_in_token = gen_random_uuid(),
                check_in_token_expires_at = events.ends_at
            FROM events
            WHERE events.id = registrations.event_id
              AND events.organization_id = registrations.organization_id
              AND registrations.check_in_token IS NULL
        ');

        DB::statement('CREATE INDEX registrations_check_in_token_expires_at_index ON registrations (check_in_token_expires_at)');
    }

    public function down(): void
    {
        Schema::table('registrations', function (Blueprint $table): void {
            $table->dropUnique(['check_in_token']);
            $table->dropIndex(['check_in_token_expires_at']);
            $table->dropColumn(['check_in_token', 'check_in_token_expires_at', 'check_in_token_revoked_at']);
        });
    }
};
