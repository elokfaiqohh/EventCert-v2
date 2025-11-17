<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth; // mendapatkan user yg login

class EventController extends Controller
{
    public function index()
    {
        // HANYA event milik user yang login
        $events = Event::where('user_id', Auth::guard('api')->id())
                       ->with('template') // 'with' memuat relasi
                       ->get();
        return response()->json($events);
    }

    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'nama_event' => 'required|string',
            'deskripsi' => 'required|string',
            'tanggal' => 'required|date',
            'template_id' => 'required|exists:templates,id',
        ]);

        // Ambil user ID dari token JWT
        $validatedData['user_id'] = Auth::guard('api')->id();

        $event = Event::create($validatedData);
        return response()->json($event->load('template'), 201);
    }

    public function show(Event $event)
    {
        // user hanya bisa melihat event miliknya
        if ($event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        return $event->load('user', 'template');
    }

    public function update(Request $request, Event $event)
    {
        if ($event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $validatedData = $request->validate([
            'nama_event' => 'sometimes|string',
            'deskripsi' => 'sometimes|string',
            'tanggal' => 'sometimes|date',
            'template_id' => 'sometimes|exists:templates,id',
        ]);

        $event->update($validatedData);
        return response()->json($event, 200);
    }

    public function destroy(Event $event)
    {
        if ($event->user_id != Auth::guard('api')->id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $event->delete();
        return response()->json(null, 204);
    }
}