<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('rekap_sertifikats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('id_template')->constrained('templates');
            $table->foreignId('id_user')->constrained('users');
            $table->string('nama_peserta');
            $table->foreignId('id_event')->constrained('events');
            $table->string('nama_event');
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('rekap_sertifikats'); }
};