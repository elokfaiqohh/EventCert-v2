<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RekapPeserta;
use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RekapPesertaController extends Controller
{
    /**
     * Tampilkan rekap peserta dari event MILIK user.
     */
    public function index()
    {
        $userId = Auth::guard('api')->id();

        // 'whereHas' untuk memfilter RekapPeserta
        // yang relasi 'event'-nya dimiliki oleh user yg login
        $rekap = RekapPeserta::whereHas('event', function ($query) use ($userId) {
            $query->where('user_id', $userId);
        })->with(['event', 'peserta'])->get();
        
        return response()->json($rekap);
    }

    /**
     * Simpan rekap peserta baru.
     */
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'id_event' => 'required|exists:events,id',
            'nama_event' => 'required|string',
            'id_peserta' => 'required|exists:pesertas,id',
            'nama_peserta' => 'required|string',
            'status_lulus' => 'required|boolean',
        ]);

        // Validasi Kepemilikan Event
        $event = Event::find($request->id_event);
        if ($event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Anda tidak memiliki event ini'], 403);
        }

        $rekap = RekapPeserta::create($validatedData);
        return response()->json($rekap->load(['event', 'peserta']), 201);
    }

    /**
     * satu rekap peserta (cek kepemilikan event).
     */
    public function show(RekapPeserta $rekapPesertum) // $rekapPesertum adalah nama default
    {
        // Muat relasi event dulu
        $rekapPesertum->load('event');

        if ($rekapPesertum->event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        
        return response()->json($rekapPesertum->load('peserta'));
    }

    /**
     * Update rekap peserta (cek kepemilikan event).
     */
    public function update(Request $request, RekapPeserta $rekapPesertum)
    {
        if ($rekapPesertum->event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $validatedData = $request->validate([
            'nama_event' => 'sometimes|string',
            'nama_peserta' => 'sometimes|string',
            'status_lulus' => 'sometimes|boolean',
        ]);

        $rekapPesertum->update($validatedData);
        return response()->json($rekapPesertum, 200);
    }

    /**
     * Hapus rekap peserta (cek kepemilikan event).
     */
    public function destroy(RekapPeserta $rekapPesertum)
    {
        if ($rekapPesertum->event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        
        $rekapPesertum->delete();
        return response()->json(null, 204);
    }
}