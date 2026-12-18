<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserApiController extends Controller
{
    use \App\Traits\ChecksTenantLimits;

    // GET /manage/users — daftar staf buat sync ke app (array DATAR, bukan paginate).
    public function index(Request $request)
    {
        $users = User::with('role')->orderBy('name')->get();

        return response()->json([
            'status' => 'success',
            'data' => $users->map(fn ($u) => $this->shape($u))->values(),
        ]);
    }

    // POST /manage/users — bikin karyawan. Password di-hash otomatis (cast model).
    public function store(Request $request)
    {
        $this->authorizeLimit('max_users', User::count(), 'User Kasir/Staf');

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'role_id' => 'required|exists:roles,id',
        ]);

        $user = User::create($validated); // is_active default true (kolom DB)

        // refresh(): tarik ulang dari DB biar is_active (default kolom) ke-hydrate, bukan null.
        return response()->json([
            'status' => 'success',
            'data' => $this->shape($user->refresh()->load('role')),
        ], 201);
    }

    // PUT /manage/users/{user} — edit profil. Password opsional (kosong = ga diubah).
    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => 'nullable|string|min:6',
            'role_id' => 'required|exists:roles,id',
        ]);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        $user->update($validated);

        return response()->json([
            'status' => 'success',
            'data' => $this->shape($user->fresh('role')),
        ]);
    }

    // PATCH /manage/users/{user}/toggle-active — flip aktif/nonaktif.
    public function toggleActive(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak dapat menonaktifkan akun sendiri.',
            ], 422);
        }

        $user->update(['is_active' => ! $user->is_active]);

        return response()->json([
            'status' => 'success',
            'data' => ['id' => $user->id, 'is_active' => (bool) $user->is_active],
        ]);
    }

    // DELETE /manage/users/{user}
    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak dapat menghapus akun sendiri.',
            ], 422);
        }

        $user->delete();

        return response()->json(['status' => 'success']);
    }

    // Bentuk 1 baris user yang dikonsumsi SyncService.syncUsers / getLocalUsers.
    private function shape(User $u): array
    {
        return [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'role_id' => $u->role_id,
            'role_name' => $u->role?->name,
            'is_active' => (bool) $u->is_active,
            'role' => $u->role ? [
                'id' => $u->role->id,
                'name' => $u->role->name,
                'display_name' => $u->role->display_name,
            ] : null,
        ];
    }
}
