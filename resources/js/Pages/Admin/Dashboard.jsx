import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatBdt } from '@/lib/money';
import {
    CalendarCheck,
    CalendarClock,
    Clock,
    PlusCircle,
    ArrowRight,
    Building2,
    Sparkles,
} from 'lucide-react';

export default function Dashboard({ metrics, pendingBookings, upcomingBookings, venue }) {
    const cards = [
        {
            label: 'Pending Requests',
            value: metrics?.pending_count ?? 0,
            hint: 'Active holds awaiting review',
            icon: Clock,
            tone: 'amber',
            href: route('admin.bookings.index'),
        },
        {
            label: 'Upcoming Confirmed',
            value: metrics?.confirmed_upcoming_count ?? 0,
            hint: 'Scheduled events from today',
            icon: CalendarCheck,
            tone: 'emerald',
            href: route('admin.bookings.index'),
        },
        {
            label: 'Available Slots (30d)',
            value: metrics?.available_slots_30d ?? 0,
            hint: 'Open dated slots next 30 days',
            icon: CalendarClock,
            tone: 'stone',
            href: route('admin.slots.index'),
        },
        {
            label: 'Confirmed Month Total',
            value: formatBdt(metrics?.month_revenue_poisha ?? 0),
            hint: 'Booked total this calendar month',
            icon: Sparkles,
            tone: 'emerald',
            href: route('admin.bookings.index'),
        },
    ];

    return (
        <AdminLayout
            title="Dashboard"
            actions={
                <>
                    <Link
                        href={route('admin.slots.index')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 transition"
                    >
                        <CalendarClock className="h-4 w-4 text-emerald-800" />
                        <span>Edit Availability</span>
                    </Link>
                    <Link
                        href={route('admin.bookings.index')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                    >
                        <PlusCircle className="h-4 w-4" />
                        <span>Add Manual Booking</span>
                    </Link>
                </>
            }
        >
            <Head title="Admin Dashboard" />

            {venue?.is_demo_content && (
                <div className="mb-6 flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <Building2 className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                        <div>
                            <div className="text-sm font-semibold text-amber-950">
                                Demo venue details are currently active
                            </div>
                            <p className="text-xs text-amber-800 mt-0.5">
                                Update Mystic Falls floor area, capacity, address, and facilities before publishing live.
                            </p>
                        </div>
                    </div>
                    <Link
                        href={route('admin.settings.edit')}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 shrink-0"
                    >
                        <span>Edit Venue Profile</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <Link
                            key={card.label}
                            href={card.href}
                            className="group rounded-xl border border-stone-200 bg-white p-5 shadow-xs hover:border-emerald-700/40 transition"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                                    {card.label}
                                </span>
                                <Icon className="h-4 w-4 text-emerald-800" />
                            </div>
                            <div className="mt-2 text-2xl font-bold text-stone-900">{card.value}</div>
                            <div className="mt-1 text-xs text-stone-500">{card.hint}</div>
                        </Link>
                    );
                })}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Pending Bookings */}
                <section className="rounded-xl border border-stone-200 bg-white shadow-xs">
                    <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                        <div>
                            <h2 className="text-base font-semibold text-stone-900">
                                Pending Bookings Requiring Attention
                            </h2>
                            <p className="text-xs text-stone-500">Active temporary holds waiting for confirmation</p>
                        </div>
                        <Link
                            href={route('admin.bookings.index')}
                            className="text-xs font-semibold text-emerald-800 hover:underline"
                        >
                            View all
                        </Link>
                    </div>
                    <div className="divide-y divide-stone-100">
                        {pendingBookings.length === 0 ? (
                            <div className="px-5 py-10 text-center text-sm text-stone-500">
                                No pending booking holds at the moment.
                            </div>
                        ) : (
                            pendingBookings.map((b) => (
                                <div key={b.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                                {b.booking_reference}
                                            </span>
                                            <span className="truncate text-sm font-medium text-stone-900">
                                                {b.customer_name}
                                            </span>
                                        </div>
                                        <div className="mt-1 text-xs text-stone-500">
                                            {b.slot_date} • {b.slot_name} • {b.event_type} ({b.guest_count} guests)
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-sm font-semibold text-stone-900">
                                            {formatBdt(b.grand_total_poisha)}
                                        </div>
                                        <div className="text-[11px] text-amber-700">
                                            {b.hold_expires_at ? `Hold until ${b.hold_expires_at}` : 'No expiry'}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Upcoming Events */}
                <section className="rounded-xl border border-stone-200 bg-white shadow-xs">
                    <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                        <div>
                            <h2 className="text-base font-semibold text-stone-900">Upcoming Confirmed Events</h2>
                            <p className="text-xs text-stone-500">Confirmed reservations on the venue schedule</p>
                        </div>
                        <Link
                            href={route('admin.slots.index')}
                            className="text-xs font-semibold text-emerald-800 hover:underline"
                        >
                            Open calendar
                        </Link>
                    </div>
                    <div className="divide-y divide-stone-100">
                        {upcomingBookings.length === 0 ? (
                            <div className="px-5 py-10 text-center text-sm text-stone-500">
                                No upcoming confirmed events scheduled yet.
                            </div>
                        ) : (
                            upcomingBookings.map((b) => (
                                <div key={b.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-xs font-semibold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                                {b.booking_reference}
                                            </span>
                                            <span className="truncate text-sm font-medium text-stone-900">
                                                {b.customer_name}
                                            </span>
                                        </div>
                                        <div className="mt-1 text-xs text-stone-500">
                                            {b.slot_date} • {b.slot_name} • {b.event_type} ({b.guest_count} guests)
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-sm font-semibold text-stone-900">
                                            {formatBdt(b.grand_total_poisha)}
                                        </div>
                                        <div className="text-[11px] uppercase tracking-wide text-stone-500">
                                            Payment: {b.payment_status}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
