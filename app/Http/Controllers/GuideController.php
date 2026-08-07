<?php

namespace App\Http\Controllers;

use Inertia\Inertia;

class GuideController extends Controller
{
    /**
     * Menampilkan halaman Panduan (guide book) untuk tenant.
     * Konten berasal dari guide_book milik plan yang sedang dilangganan tenant.
     */
    public function index()
    {
        $tenant = tenant();

        $guide = null;
        if ($tenant) {
            $subscription = $tenant->activeSubscription()->with('plan')->first();
            if ($subscription && $subscription->status === 'active' && $subscription->plan) {
                $guide = $subscription->plan->guide_book ?? null;
            }
        }

        return Inertia::render('Guide/Index', [
            'guide' => $guide,
        ]);
    }
}
