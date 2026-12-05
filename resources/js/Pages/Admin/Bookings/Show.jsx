import React from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { ArrowLeft, CheckCircle2, XCircle, Ban, CreditCard } from 'lucide-react';

export default function Show({ booking, paymentMethods }) {
    const notesForm = useForm({
        internal_notes: booking.internal_notes || '',
    });

    const paymentForm = useForm({
        payment_type: 'payment',
        amount_bdt: '',
        payment_method: 'cash',
        reference: '',
        notes: '',
        paid_at: new Date().toISOString().slice(0, 16),
    });

    const submitPayment = (e) => {
        e.preventDefault();
        paymentForm.post(route('admin.bookings.payments.store', booking.id), {
            onSuccess: () => paymentForm.reset('amount_bdt', 'reference', 'notes'),
        });
    };

    return (
        <AdminLayout
            title={`Booking ${booking.booking_reference}`}
            actions={
                <div className="flex flex-wrap gap-2">
                    <Link
                        href={route('admin.bookings.index')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Bookings</span>
                    </Link>

                    {booking.status === 'pending' && !booking.is_hold_expired && (
                        <button
                            type="button"
                            onClick={() => router.post(route('admin.bookings.confirm', booking.id))}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Confirm Booking</span>
                        </button>
                    )}

                    {(booking.status === 'expired' || (booking.status === 'pending' && booking.is_hold_expired)) && (
                        <button
                            type="button"
                            onClick={() =>
                                router.post(route('admin.bookings.confirm', booking.id), {
                                    recheck_availability: true,
                                })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Recheck Availability & Confirm</span>
                        </button>
                    )}

                    {(booking.status === 'pending' || booking.status === 'expired') && (
                        <button
                            type="button"
                            onClick={() => router.post(route('admin.bookings.decline', booking.id))}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                            <XCircle className="h-4 w-4" />
                            <span>Decline</span>
                        </button>
                    )}

                    {booking.status === 'confirmed' && (
                        <button
                            type="button"
                            onClick={() => {
                                if (window.confirm('Cancel this confirmed booking and release the slot?')) {
                                    router.post(route('admin.bookings.cancel', booking.id));
                                }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                            <Ban className="h-4 w-4" />
                            <span>Cancel Booking</span>
                        </button>
                    )}
                </div>
            }
        >
            <Head title={`Booking ${booking.booking_reference}`} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Left 2 Columns: Summary, Quote Snapshot & Payments */}
                <div className="lg:col-span-2 space-y-6">
                    <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
                            <div>
                                <div className="text-xs uppercase tracking-wider text-stone-500">Event Slot</div>
                                <div className="text-lg font-semibold text-stone-900">
                                    {booking.slot_date} — {booking.slot_name}
                                </div>
                                <div className="text-xs text-stone-500">
                                    {booking.start_at} → {booking.end_at}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="inline-flex rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-800">
                                    Booking Status: {booking.status_label}
                                </div>
                                {booking.hold_expires_at && booking.status === 'pending' && (
                                    <div className="mt-1 text-xs text-amber-700">
                                        Hold expires: {booking.hold_expires_at}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                            <div>
                                <div className="text-xs font-semibold uppercase text-stone-400">Customer</div>
                                <div className="mt-1 font-semibold text-stone-900">{booking.customer_name}</div>
                                <div className="text-stone-600">{booking.customer_phone_normalized}</div>
                                {booking.customer_email && <div className="text-stone-600">{booking.customer_email}</div>}
                            </div>
                            <div>
                                <div className="text-xs font-semibold uppercase text-stone-400">Event Details</div>
                                <div className="mt-1 text-stone-800">Type: {booking.event_type}</div>
                                <div className="text-stone-800">Guests: {booking.guest_count}</div>
                                {booking.customer_notes && (
                                    <div className="mt-1 text-xs text-stone-600 bg-stone-50 rounded p-2">
                                        Customer Note: {booking.customer_notes}
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Itemized Quote Snapshot */}
                    <section className="rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                        <div className="border-b border-stone-200 px-6 py-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-stone-900">
                                Saved Itemized Quote Snapshot
                            </h2>
                            <span className="text-xs text-stone-500">Immutable historical pricing</span>
                        </div>
                        <table className="min-w-full divide-y divide-stone-200 text-sm">
                            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase text-stone-500">
                                <tr>
                                    <th className="px-6 py-3">Line Item</th>
                                    <th className="px-4 py-3 text-right">Qty</th>
                                    <th className="px-4 py-3 text-right">Unit</th>
                                    <th className="px-6 py-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {booking.items.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-6 py-3 text-stone-900">{item.title}</td>
                                        <td className="px-4 py-3 text-right text-stone-600">{item.quantity}</td>
                                        <td className="px-4 py-3 text-right text-stone-600">{item.unit_price_formatted}</td>
                                        <td className="px-6 py-3 text-right font-medium text-stone-900">
                                            {item.total_price_formatted}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-stone-50 font-semibold">
                                <tr>
                                    <td colSpan={3} className="px-6 py-3 text-right text-stone-700">
                                        Grand Total
                                    </td>
                                    <td className="px-6 py-3 text-right text-lg text-emerald-950">
                                        {booking.grand_total_formatted}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </section>

                    {/* Manual Payment History */}
                    <section className="rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                        <div className="border-b border-stone-200 px-6 py-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-semibold text-stone-900">Manual Payment Ledger</h2>
                                <p className="text-xs text-stone-500">
                                    Payment status is tracked independently from booking status.
                                </p>
                            </div>
                            <div className="text-right">
                                <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-900">
                                    {booking.payment_status_label} • Paid {booking.amount_paid_formatted}
                                </span>
                                <div className="text-xs text-stone-500 mt-1">
                                    Balance Due: {booking.balance_due_formatted}
                                </div>
                            </div>
                        </div>

                        <div className="divide-y divide-stone-100">
                            {booking.payments.length === 0 ? (
                                <div className="px-6 py-8 text-center text-sm text-stone-500">
                                    No manual payments recorded yet.
                                </div>
                            ) : (
                                booking.payments.map((p) => (
                                    <div key={p.id} className="px-6 py-3 flex items-center justify-between text-sm">
                                        <div>
                                            <div className="font-medium text-stone-900">
                                                {p.payment_type === 'refund' ? 'Refund' : 'Payment'} via {p.payment_method_label}
                                            </div>
                                            <div className="text-xs text-stone-500">
                                                {p.paid_at} {p.reference ? `• Ref: ${p.reference}` : ''}
                                                {p.recorded_by ? ` • By ${p.recorded_by}` : ''}
                                            </div>
                                            {p.notes && <div className="text-xs text-stone-600 mt-0.5">{p.notes}</div>}
                                        </div>
                                        <div
                                            className={`font-semibold ${
                                                p.payment_type === 'refund' ? 'text-red-700' : 'text-emerald-900'
                                            }`}
                                        >
                                            {p.payment_type === 'refund' ? '-' : '+'}
                                            {p.amount_formatted}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>

                {/* Right Column: Record Manual Payment + Internal Notes */}
                <div className="space-y-6">
                    <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                            <CreditCard className="h-4 w-4 text-emerald-800" />
                            <span>Record Manual Payment</span>
                        </h3>
                        <form onSubmit={submitPayment} className="mt-4 space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Type</label>
                                    <select
                                        value={paymentForm.data.payment_type}
                                        onChange={(e) => paymentForm.setData('payment_type', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm"
                                    >
                                        <option value="payment">Payment Received</option>
                                        <option value="refund">Refund Issued</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Amount (BDT)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="1"
                                        required
                                        value={paymentForm.data.amount_bdt}
                                        onChange={(e) => paymentForm.setData('amount_bdt', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Method</label>
                                <select
                                    value={paymentForm.data.payment_method}
                                    onChange={(e) => paymentForm.setData('payment_method', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                >
                                    {Object.entries(paymentMethods).map(([k, label]) => (
                                        <option key={k} value={k}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Date & Time</label>
                                <input
                                    type="datetime-local"
                                    required
                                    value={paymentForm.data.paid_at}
                                    onChange={(e) => paymentForm.setData('paid_at', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Receipt / TrxID Reference</label>
                                <input
                                    type="text"
                                    value={paymentForm.data.reference}
                                    onChange={(e) => paymentForm.setData('reference', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Notes</label>
                                <textarea
                                    rows={2}
                                    value={paymentForm.data.notes}
                                    onChange={(e) => paymentForm.setData('notes', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={paymentForm.processing}
                                className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                Record Entry
                            </button>
                        </form>
                    </section>

                    <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h3 className="text-base font-semibold text-stone-900">Internal Staff Notes</h3>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                notesForm.patch(route('admin.bookings.notes', booking.id));
                            }}
                            className="mt-3 space-y-3"
                        >
                            <textarea
                                rows={4}
                                value={notesForm.data.internal_notes}
                                onChange={(e) => notesForm.setData('internal_notes', e.target.value)}
                                placeholder="Private internal notes (never shown to public visitors)..."
                                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                            <button
                                type="submit"
                                disabled={notesForm.processing}
                                className="w-full rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
                            >
                                Save Internal Notes
                            </button>
                        </form>
                    </section>
                </div>
            </div>
        </AdminLayout>
    );
}
