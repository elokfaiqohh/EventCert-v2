<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\V1\LoginRequest;
use App\Models\V2\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class AuthController
{
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower(trim((string) $request->input('email')))])->first();

        if ($user === null || ! Hash::check((string) $request->input('password'), $user->password)) {
            return response()->json(['message' => 'Email atau password tidak valid.'], 401);
        }

        if ($user->organizations()->wherePivot('status', 'active')->doesntExist() && $user->platform_role !== 'super_admin') {
            return response()->json(['message' => 'Akun ini belum terhubung ke organisasi aktif.'], 403);
        }

        Auth::guard('web')->login($user);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json(['data' => $this->userPayload($user)]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->userPayload($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Berhasil keluar.']);
    }

    private function userPayload(User $user): array
    {
        return [
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'platformRole' => $user->platform_role,
            'organizations' => $user->organizations()
                ->wherePivot('status', 'active')
                ->get()
                ->map(fn ($organization) => [
                    'id' => $organization->slug,
                    'slug' => $organization->slug,
                    'name' => $organization->name,
                    'role' => $organization->pivot->role,
                ])
                ->values()
                ->all(),
        ];
    }
}

