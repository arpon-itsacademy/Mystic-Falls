import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { CheckCircle2, Calendar, Clock } from 'lucide-react';

export default function BookingConfirmation({ booking }) {
    return (
        <PublicLayout>
            <Head title={`Booking ${booking.booking_reference}`} />

            <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
                <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-10 shadow-sm">
                    <div className="flex items-center gap-3 text-emerald-800">
                        <CheckCircle2 className="h-8 w-8" />
                        <div>
                            <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                                Booking Request Received
                            </div>
                            <h1 className="font-heading text-3xl font-bold text-stone-900">
                                Reference: {booking.booking_reference}
                            </h1>
                        </div>
                    </div>

                    <p className="mt-4 text-sm text-stone-600">
                        Thank you, <strong>{booking.customer_name}</strong>. Your slot is currently held under{' '}
                        <strong>{booking.status_label}</strong>
                        {booking.hold_expires_at ? ` until ${booking.hold_expires_at}` : ''}. Our Mystic Falls team will review and confirm shortly.
                    </p>

                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-stone-50 p-4 border border-stone-200 text-sm">
                        <div className="flex items-start gap-2">
                            <Calendar className="h-4 w-4 text-emerald-800 mt-0.5" />
                            <div>
                                <div className="font-semibold text-stone-900">{booking.slot_date}</div>
                                <div className="text-xs text-stone-500">{booking.slot_name}</div>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <Clock className="h-4 w-4 text-emerald-800 mt-0.5" />
                            <div>
                                <div className="font-semibold text-stone-900">
                                    {booking.start_time_label} – {booking.end_time_label}
                                </div>
                                <div className="text-xs text-stone-500">
                                    {booking.event_type} • {booking.guest_count} guests
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-3">
                            Itemized Summary
                        </h2>
                        <div className="divide-y divide-stone-100 border-t border-b border-stone-200 text-sm">
                            {booking.items.map((item, idx) => (
                                <div key={idx} className="py-2.5 flex justify-between gap-4">
                                    <div>
                                        <span className="font-medium text-stone-900">{item.title}</span>
                                        {item.quantity > 1 && (
                                            <span className="ml-2 text-xs text-stone-500">
                                                ({item.quantity} × {item.unit_price_formatted})
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-semibold text-stone-900">{item.total_price_formatted}</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                            <span className="text-sm font-semibold text-stone-700">Estimated Grand Total</span>
                            <span className="text-2xl font-bold text-emerald-950">
                                {booking.grand_total_formatted}
                            </span>
                        </div>
                    </div>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                            href="/"
                            className="rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                            Return Home
                        </Link>
                        <Link
                            href={route('public.availability')}
                            className="rounded-lg border border-stone-300 px-5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
                        >
                            View Availability Calendar
                        </Link>
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
