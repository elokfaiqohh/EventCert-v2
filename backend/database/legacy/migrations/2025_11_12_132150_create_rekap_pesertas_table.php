<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('rekap_pesertas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('id_event')->constrained('events');
            $table->string('nama_event');
            $table->foreignId('id_peserta')->constrained('pesertas');
            $table->string('nama_peserta');
            $table->boolean('status_lulus')->default(false);
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('rekap_pesertas'); }
};