import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatBdt } from '@/lib/money';
import { Search, Plus, Eye, X } from 'lucide-react';

const STATUS_STYLE = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    confirmed: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    declined: 'bg-red-50 text-red-800 border-red-200',
    cancelled: 'bg-stone-100 text-stone-700 border-stone-200',
    expired: 'bg-stone-100 text-stone-500 border-stone-200',
};

const PAYMENT_STYLE = {
    unpaid: 'bg-red-50 text-red-700',
    partial: 'bg-amber-50 text-amber-800',
    paid: 'bg-emerald-50 text-emerald-800',
    refunded: 'bg-stone-100 text-stone-700',
};

export default function Index({
    bookings,
    filters,
    statuses,
    paymentStatuses,
    availableSlots,
    decorationPackages,
    cateringMenus,
    cateringItems,
    extras,
    preselectedSlotId,
}) {
    const [showManual, setShowManual] = useState(Boolean(preselectedSlotId));
    const [filterState, setFilterState] = useState({
        search: filters.search || '',
        status: filters.status || '',
        payment_status: filters.payment_status || '',
        date: filters.date || '',
    });

    const manualForm = useForm({
        venue_slot_id: preselectedSlotId ? String(preselectedSlotId) : availableSlots[0]?.id ? String(availableSlots[0].id) : '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        event_type: 'Wedding Reception',
        guest_count: 200,
        decoration_mode: 'own',
        decoration_package_id: '',
        catering_mode: 'own',
        catering_menu_id: '',
        catering_addon_item_ids: [],
        catering_custom_item_ids: [],
        extra_ids: [],
        initial_status: 'confirmed',
        customer_notes: '',
        internal_notes: '',
    });

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route('admin.bookings.index'), filterState, { preserveState: true, replace: true });
    };

    const submitManual = (e) => {
        e.preventDefault();
        manualForm.post(route('admin.bookings.manual.store'), {
            onSuccess: () => setShowManual(false),
        });
    };

    return (
        <AdminLayout
            title="Bookings"
            actions={
                <button
                    type="button"
                    onClick={() => setShowManual(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                    <Plus className="h-4 w-4" />
                    <span>Add Manual Booking</span>
                </button>
            }
        >
            <Head title="Bookings" />

            <div className="rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                <form
                    onSubmit={applyFilters}
                    className="grid grid-cols-1 gap-3 border-b border-stone-200 p-4 sm:grid-cols-2 lg:grid-cols-5"
                >
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                        <input
                            type="text"
                            value={filterState.search}
                            onChange={(e) => setFilterState({ ...filterState, search: e.target.value })}
                            placeholder="Ref, name, phone, event..."
                            className="w-full rounded-lg border border-stone-300 pl-9 pr-3 py-1.5 text-sm"
                        />
                    </div>
                    <select
                        value={filterState.status}
                        onChange={(e) => setFilterState({ ...filterState, status: e.target.value })}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                    >
                        <option value="">All Booking Statuses</option>
                        {Object.entries(statuses).map(([k, label]) => (
                            <option key={k} value={k}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filterState.payment_status}
                        onChange={(e) => setFilterState({ ...filterState, payment_status: e.target.value })}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                    >
                        <option value="">All Payment Statuses</option>
                        {Object.entries(paymentStatuses).map(([k, label]) => (
                            <option key={k} value={k}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <input
                        type="date"
                        value={filterState.date}
                        onChange={(e) => setFilterState({ ...filterState, date: e.target.value })}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                        <button
                            type="submit"
                            className="flex-1 rounded-lg bg-emerald-900 px-3 py-1.5 text-sm font-semibold text-white"
                        >
                            Filter
                        </button>
                        <button
                            type="button"
                            onClick={() => router.get(route('admin.bookings.index'))}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-600"
                        >
                            Reset
                        </button>
                    </div>
                </form>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-stone-200 text-sm">
                        <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                            <tr>
                                <th className="px-4 py-3">Reference</th>
                                <th className="px-4 py-3">Customer</th>
                                <th className="px-4 py-3">Event & Slot</th>
                                <th className="px-4 py-3">Total / Paid</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                            {bookings.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-stone-500">
                                        No bookings matched your criteria.
                                    </td>
                                </tr>
                            ) : (
                                bookings.data.map((b) => (
                                    <tr key={b.id} className="hover:bg-stone-50/70">
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <Link
                                                href={route('admin.bookings.show', b.id)}
                                                className="font-mono text-xs font-semibold text-emerald-900 hover:underline"
                                            >
                                                {b.booking_reference}
                                            </Link>
                                            <div className="text-[11px] text-stone-400">{b.created_at}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-stone-900">{b.customer_name}</div>
                                            <div className="text-xs text-stone-500">{b.customer_phone}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-stone-900">
                                                {b.slot_date} • {b.slot_name}
                                            </div>
                                            <div className="text-xs text-stone-500">
                                                {b.event_type} • {b.guest_count} guests
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="font-semibold text-stone-900">{b.grand_total_formatted}</div>
                                            <span
                                                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                                    PAYMENT_STYLE[b.payment_status] || ''
                                                }`}
                                            >
                                                {b.payment_status_label}: {b.amount_paid_formatted}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span
                                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                                    STATUS_STYLE[b.status] || ''
                                                }`}
                                            >
                                                {b.status_label}
                                            </span>
                                            {b.status === 'pending' && b.hold_expires_at && (
                                                <div className="text-[10px] text-amber-700 mt-0.5">
                                                    Expires {b.hold_expires_at}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <Link
                                                href={route('admin.bookings.show', b.id)}
                                                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                                <span>Manage</span>
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Manual Booking Modal */}
            {showManual && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
                    <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl my-8">
                        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                            <h2 className="text-lg font-semibold text-stone-900">Create Manual Booking</h2>
                            <button type="button" onClick={() => setShowManual(false)} className="text-stone-400 hover:text-stone-700">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submitManual} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Available Dated Slot</label>
                                <select
                                    required
                                    value={manualForm.data.venue_slot_id}
                                    onChange={(e) => manualForm.setData('venue_slot_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                >
                                    <option value="">Select available slot...</option>
                                    {availableSlots.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.slot_date} — {s.name} ({s.start_time_label}–{s.end_time_label}) — {s.resolved_price_formatted}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Customer Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={manualForm.data.customer_name}
                                        onChange={(e) => manualForm.setData('customer_name', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">BD Mobile</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="017XXXXXXXX"
                                        value={manualForm.data.customer_phone}
                                        onChange={(e) => manualForm.setData('customer_phone', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    {manualForm.errors.customer_phone && (
                                        <p className="mt-1 text-xs text-red-600">{manualForm.errors.customer_phone}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Email (optional)</label>
                                    <input
                                        type="email"
                                        value={manualForm.data.customer_email}
                                        onChange={(e) => manualForm.setData('customer_email', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Event Type</label>
                                    <input
                                        type="text"
                                        required
                                        value={manualForm.data.event_type}
                                        onChange={(e) => manualForm.setData('event_type', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Guest Count</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={manualForm.data.guest_count}
                                        onChange={(e) => manualForm.setData('guest_count', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Initial Status</label>
                                    <select
                                        value={manualForm.data.initial_status}
                                        onChange={(e) => manualForm.setData('initial_status', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    >
                                        <option value="confirmed">Confirmed</option>
                                        <option value="pending">Pending Hold</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Decoration</label>
                                    <select
                                        value={manualForm.data.decoration_mode}
                                        onChange={(e) => manualForm.setData('decoration_mode', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    >
                                        <option value="own">Customer's Own Decoration</option>
                                        <option value="package">Mystic Falls Package</option>
                                    </select>
                                    {manualForm.data.decoration_mode === 'package' && (
                                        <select
                                            required
                                            value={manualForm.data.decoration_package_id}
                                            onChange={(e) => manualForm.setData('decoration_package_id', e.target.value)}
                                            className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                        >
                                            <option value="">Choose package...</option>
                                            {decorationPackages.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.name} ({formatBdt(p.price_poisha)})
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Catering</label>
                                    <select
                                        value={manualForm.data.catering_mode}
                                        onChange={(e) => manualForm.setData('catering_mode', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    >
                                        <option value="own">Customer's Own Catering</option>
                                        <option value="preset">Preset Catering Menu</option>
                                    </select>
                                    {manualForm.data.catering_mode === 'preset' && (
                                        <select
                                            required
                                            value={manualForm.data.catering_menu_id}
                                            onChange={(e) => manualForm.setData('catering_menu_id', e.target.value)}
                                            className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                        >
                                            <option value="">Choose menu...</option>
                                            {cateringMenus.map((m) => (
                                                <option key={m.id} value={m.id}>
                                                    {m.name} ({formatBdt(m.base_price_per_person_poisha)}/head)
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>

                            {extras.length > 0 && (
                                <div>
                                    <label className="block text-xs font-medium text-stone-700 mb-1">Optional Extras</label>
                                    <div className="flex flex-wrap gap-3">
                                        {extras.map((ex) => (
                                            <label key={ex.id} className="flex items-center gap-1.5 text-xs">
                                                <input
                                                    type="checkbox"
                                                    checked={manualForm.data.extra_ids.includes(ex.id)}
                                                    onChange={(e) =>
                                                        manualForm.setData(
                                                            'extra_ids',
                                                            e.target.checked
                                                                ? [...manualForm.data.extra_ids, ex.id]
                                                                : manualForm.data.extra_ids.filter((id) => id !== ex.id)
                                                        )
                                                    }
                                                />
                                                <span>{ex.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-medium text-stone-700">Internal Notes</label>
                                <textarea
                                    rows={2}
                                    value={manualForm.data.internal_notes}
                                    onChange={(e) => manualForm.setData('internal_notes', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowManual(false)}
                                    className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={manualForm.processing}
                                    className="rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    Create Booking
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
