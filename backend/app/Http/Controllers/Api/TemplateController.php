<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Template;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TemplateController extends Controller
{
    /**
     * Tampilkan semua template MILIK user yang login.
     */
    public function index()
    {
        $templates = Template::where('user_id', Auth::guard('api')->id())
                             ->with('user')
                             ->get();
        return response()->json($templates);
    }

    /**
     * Simpan template baru.
     */
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'nama' => 'required|string',
            'deskripsi' => 'required|string',
            'folder' => 'required|string',
            'nama_event' => 'required|string',
        ]);

        // relasi untuk membuat template, 'user_id' terisi otomatis
        $template = Auth::guard('api')->user()->templates()->create($validatedData);

        return response()->json($template, 201);
    }

    /**
     * satu template (cek kepemilikan).
     */
    public function show(Template $template)
    {
        if ($template->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        return response()->json($template->load('user'));
    }

    /**
     * Update template (cek kepemilikan).
     */
    public function update(Request $request, Template $template)
    {
        if ($template->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $validatedData = $request->validate([
            'nama' => 'sometimes|string',
            'deskripsi' => 'sometimes|string',
            'folder' => 'sometimes|string',
            'nama_event' => 'sometimes|string',
        ]);

        $template->update($validatedData);
        return response()->json($template, 200);
    }

    /**
     * Hapus template (cek kepemilikan).
     */
    public function destroy(Template $template)
    {
        if ($template->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $template->delete();
        return response()->json(null, 204);
    }
}