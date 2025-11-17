<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Peserta;
use Illuminate\Http\Request;

class PesertaController extends Controller
{
    // Admin bisa melihat semua peserta
    public function index()
    {
        return Peserta::with('event')->get();
    }

// public
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'nama' => 'required|string',
            'email' => 'required|email',
            'tanggal_daftar' => 'required|string',
            'id_webinar' => 'required|exists:events,id',
            'status' => 'required|boolean',
        ]);

        $peserta = Peserta::create($validatedData);
        return response()->json($peserta, 201);
    }

    // Admin melihat detail peserta
    public function show(Peserta $peserta)
    {
        return $peserta->load('event');
    }
}