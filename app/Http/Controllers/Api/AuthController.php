<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        // Pesan generik: jangan bocorin ada/tidaknya user, hash-match, atau tenant.
        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'Akun ini nonaktif. Hubungi pemilik toko.',
            ], 403);
        }

        $token = $user->createToken('mobile-app-token')->plainTextToken;

        return response()->json(array_merge([
            'message' => 'Login successful',
            'token' => $token,
        ], $this->userPayload($user)));
    }

    // GET /user — sama seperti login tapi tanpa token (buat re-hydrate sesi).
    public function me(Request $request)
    {
        return response()->json($this->userPayload($request->user()));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Successfully logged out',
        ]);
    }

    /**
     * Bentuk payload user yang dikonsumsi mobile app: identitas + peran + izin.
     * Dipakai bareng login() dan me() biar kontraknya konsisten.
     */
    private function userPayload(User $user): array
    {
        $user->loadMissing('role.permissions');
        $role = $user->role;

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role_id' => $user->role_id,
                'is_active' => (bool) $user->is_active,
            ],
            'role' => $role?->name,
            'role_display' => $role?->display_name ?? $role?->name,
            'permissions' => $role ? $role->permissions->pluck('name')->values()->all() : [],
            'is_admin' => $user->isAdmin(),
        ];
    }
}
