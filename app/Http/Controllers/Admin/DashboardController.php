<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Venue;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $pendingBookings = [];
        $upcomingBookings = [];
        $metrics = [
            'pending_count' => 0,
            'confirmed_upcoming_count' => 0,
            'available_slots_30d' => 0,
            'month_revenue_poisha' => 0,
        ];

        if (Schema::hasTable('bookings')) {
            $now = now('Asia/Dhaka');

            $pendingBookings = DB::table('bookings')
                ->where('status', 'pending')
                ->where(function ($q) use ($now) {
                    $q->whereNull('hold_expires_at')
                        ->orWhere('hold_expires_at', '>', $now);
                })
                ->orderBy('hold_expires_at')
                ->limit(8)
                ->get([
                    'id',
                    'booking_reference',
                    'customer_name',
                    'customer_phone_normalized',
                    'event_type',
                    'guest_count',
                    'slot_date',
                    'slot_name',
                    'grand_total_poisha',
                    'hold_expires_at',
                    'created_at',
                ]);

            $upcomingBookings = DB::table('bookings')
                ->where('status', 'confirmed')
                ->where('slot_date', '>=', $now->toDateString())
                ->orderBy('start_at')
                ->limit(8)
                ->get([
                    'id',
                    'booking_reference',
                    'customer_name',
                    'event_type',
                    'guest_count',
                    'slot_date',
                    'slot_name',
                    'grand_total_poisha',
                    'payment_status',
                    'amount_paid_poisha',
                ]);

            $metrics['pending_count'] = DB::table('bookings')
                ->where('status', 'pending')
                ->where(function ($q) use ($now) {
                    $q->whereNull('hold_expires_at')
                        ->orWhere('hold_expires_at', '>', $now);
                })
                ->count();

            $metrics['confirmed_upcoming_count'] = DB::table('bookings')
                ->where('status', 'confirmed')
                ->where('slot_date', '>=', $now->toDateString())
                ->count();

            $metrics['month_revenue_poisha'] = (int) DB::table('bookings')
                ->where('status', 'confirmed')
                ->whereBetween('slot_date', [
                    $now->copy()->startOfMonth()->toDateString(),
                    $now->copy()->endOfMonth()->toDateString(),
                ])
                ->sum('grand_total_poisha');
        }

        if (Schema::hasTable('venue_slots')) {
            $today = now('Asia/Dhaka')->toDateString();
            $in30Days = now('Asia/Dhaka')->addDays(30)->toDateString();

            $metrics['available_slots_30d'] = DB::table('venue_slots')
                ->whereBetween('slot_date', [$today, $in30Days])
                ->where('status', 'available')
                ->count();
        }

        return Inertia::render('Admin/Dashboard', [
            'metrics' => $metrics,
            'pendingBookings' => $pendingBookings,
            'upcomingBookings' => $upcomingBookings,
            'venue' => Venue::current(),
        ]);
    }
}
