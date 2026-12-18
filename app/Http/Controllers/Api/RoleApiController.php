<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use Illuminate\Http\Request;

class RoleApiController extends Controller
{
    // GET /manage/roles — peran + daftar NAMA permission (samain sama payload /login,
    // supaya resolusi izin di app konsisten, termasuk buat login kasir offline).
    public function index(Request $request)
    {
        $roles = Role::with('permissions:id,name')->orderBy('name')->get();

        return response()->json([
            'status' => 'success',
            'data' => $roles->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'display_name' => $r->display_name,
                'permissions' => $r->permissions->pluck('name')->values()->all(),
            ])->values(),
        ]);
    }
}
