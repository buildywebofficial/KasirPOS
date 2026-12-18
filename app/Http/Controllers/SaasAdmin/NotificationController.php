<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;

class NotificationController extends Controller
{
    public function read(string $id)
    {
        $admin = Auth::guard("saas_admin")->user();
        $notification = $admin?->notifications()->where("id", $id)->first();
        if ($notification) {
            $notification->markAsRead();
        }
        return redirect()->back();
    }

    public function readAll()
    {
        $admin = Auth::guard("saas_admin")->user();
        $admin?->unreadNotifications->markAsRead();
        return redirect()->back();
    }
}
