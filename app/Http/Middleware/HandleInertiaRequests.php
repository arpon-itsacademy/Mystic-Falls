<?php

namespace App\Http\Middleware;

use App\Models\SiteSetting;
use App\Models\Venue;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $siteSettings = [];
        $venue = null;
        $pendingBookingsCount = 0;

        if (Schema::hasTable('site_settings')) {
            $siteSettings = SiteSetting::resolved();
        }

        if (Schema::hasTable('venues')) {
            $venue = Venue::query()->first();
        }

        if ($user && Schema::hasTable('bookings')) {
            $pendingBookingsCount = \Illuminate\Support\Facades\DB::table('bookings')
                ->where('status', 'pending')
                ->where(function ($q) {
                    $q->whereNull('hold_expires_at')
                        ->orWhere('hold_expires_at', '>', now());
                })
                ->count();
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'is_administrator' => $user->isAdministrator(),
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
            ],
            'siteSettings' => $siteSettings,
            'venueSummary' => $venue ? [
                'name' => $venue->name,
                'tagline' => $venue->tagline,
                'phone' => $venue->phone,
                'email' => $venue->email,
                'address' => $venue->address,
                'is_demo_content' => $venue->is_demo_content,
            ] : null,
            'adminStats' => [
                'pendingBookingsCount' => $pendingBookingsCount,
            ],
        ];
    }
}
