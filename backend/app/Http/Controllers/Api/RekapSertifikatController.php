<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RekapSertifikat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RekapSertifikatController extends Controller
{
    /**
     * semua rekap sertifikat MILIK user yang login.
     */
    public function index()
    {
        $rekap = RekapSertifikat::where('id_user', Auth::guard('api')->id())
                                ->with(['event', 'template'])
                                ->get();
        return response()->json($rekap);
    }

    /**
     * Simpan rekap sertifikat baru.
     */
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'id_template' => 'required|exists:templates,id',
            'nama_peserta' => 'required|string',
            'id_event' => 'required|exists:events,id',
            'nama_event' => 'required|string',
        ]);

        // user_id dari user yang sedang login
        $validatedData['id_user'] = Auth::guard('api')->id();
        
        $rekap = RekapSertifikat::create($validatedData);

        return response()->json($rekap->load(['event', 'template']), 201);
    }

    /**
     * Tampilkan satu rekap (cek kepemilikan).
     */
    public function show(RekapSertifikat $rekapSertifikat)
    {
        if ($rekapSertifikat->id_user != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        return response()->json($rekapSertifikat->load(['event', 'template', 'user']));
    }

    /**
     * Update rekap (cek kepemilikan).
     */
    public function update(Request $request, RekapSertifikat $rekapSertifikat)
    {
        if ($rekapSertifikat->id_user != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $validatedData = $request->validate([
            'id_template' => 'sometimes|exists:templates,id',
            'nama_peserta' => 'sometimes|string',
            'id_event' => 'sometimes|exists:events,id',
            'nama_event' => 'sometimes|string',
        ]);

        $rekapSertifikat->update($validatedData);
        return response()->json($rekapSertifikat, 200);
    }

    /**
     * Hapus rekap (cek kepemilikan).
     */
    public function destroy(RekapSertifikat $rekapSertifikat)
    {
        if ($rekapSertifikat->id_user != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        
        $rekapSertifikat->delete();
        return response()->json(null, 204);
    }
}