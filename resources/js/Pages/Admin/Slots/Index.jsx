import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import AdminLayout from '@/Layouts/AdminLayout';
import {
    Calendar,
    Clock,
    Lock,
    Unlock,
    Plus,
    Trash2,
    Pencil,
    Eye,
    CheckCircle2,
    Ban,
    BookmarkCheck,
} from 'lucide-react';

const WEEKDAYS = [
    { iso: 1, label: 'Mon' },
    { iso: 2, label: 'Tue' },
    { iso: 3, label: 'Wed' },
    { iso: 4, label: 'Thu' },
    { iso: 5, label: 'Fri' },
    { iso: 6, label: 'Sat' },
    { iso: 7, label: 'Sun' },
];

const STATUS_BADGES = {
    available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    booked: 'bg-sky-50 text-sky-900 border-sky-200',
    booked_offline: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    blocked: 'bg-red-50 text-red-800 border-red-200',
};

export default function Index({ filters, slots, templates, blockedDates }) {
    const [tab, setTab] = useState('calendar'); // calendar | generator | templates
    const [filterState, setFilterState] = useState({
        month: filters.month || '',
        date: filters.date || '',
        slot_template_id: filters.slot_template_id || '',
        status: filters.status || '',
    });

    // Bulk generator state + preview
    const [bulkForm, setBulkForm] = useState({
        slot_template_id: templates[0]?.id ? String(templates[0].id) : '',
        mode: 'weekdays',
        single_date: '',
        start_date: '',
        end_date: '',
        weekdays: [5, 6],
    });
    const [previewData, setPreviewData] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState('');

    // Template modal/form
    const [editingTemplate, setEditingTemplate] = useState(null);
    const templateForm = useForm({
        name: '',
        start_time: '18:00',
        end_time: '23:30',
        base_fee_bdt: '85000',
        is_active: true,
        sort_order: 0,
        notes: '',
    });

    // Custom dated slot form
    const customSlotForm = useForm({
        slot_date: '',
        name: '',
        start_time: '12:00',
        end_time: '16:00',
        base_fee_bdt: '55000',
        notes: '',
    });

    // Edit dated slot modal
    const [editingSlot, setEditingSlot] = useState(null);
    const editSlotForm = useForm({
        name: '',
        start_time: '',
        end_time: '',
        base_fee_bdt: '',
        notes: '',
    });

    // Block full date form
    const blockDateForm = useForm({
        block_date: '',
        reason: '',
    });

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route('admin.slots.index'), filterState, { preserveState: true, replace: true });
    };

    const toggleWeekday = (iso) => {
        setBulkForm((prev) => ({
            ...prev,
            weekdays: prev.weekdays.includes(iso)
                ? prev.weekdays.filter((d) => d !== iso)
                : [...prev.weekdays, iso],
        }));
        setPreviewData(null);
    };

    const handlePreviewBulk = async () => {
        setPreviewLoading(true);
        setPreviewError('');
        try {
            const res = await axios.post(route('admin.slots.bulk.preview'), bulkForm);
            setPreviewData(res.data);
        } catch (err) {
            setPreviewError(err.response?.data?.message || 'Unable to generate preview. Check your dates and template.');
            setPreviewData(null);
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleApplyBulk = () => {
        router.post(route('admin.slots.bulk.apply'), bulkForm, {
            onSuccess: () => {
                setPreviewData(null);
                setTab('calendar');
            },
        });
    };

    const submitTemplate = (e) => {
        e.preventDefault();
        if (editingTemplate) {
            templateForm.put(route('admin.slots.templates.update', editingTemplate.id), {
                onSuccess: () => {
                    setEditingTemplate(null);
                    templateForm.reset();
                },
            });
        } else {
            templateForm.post(route('admin.slots.templates.store'), {
                onSuccess: () => templateForm.reset(),
            });
        }
    };

    const startEditTemplate = (tpl) => {
        setEditingTemplate(tpl);
        templateForm.setData({
            name: tpl.name,
            start_time: tpl.start_time,
            end_time: tpl.end_time,
            base_fee_bdt: tpl.base_fee_bdt,
            is_active: Boolean(tpl.is_active),
            sort_order: tpl.sort_order ?? 0,
            notes: tpl.notes || '',
        });
    };

    const startEditSlot = (slot) => {
        const startTime = slot.start_at.slice(11, 16);
        const endTime = slot.end_at.slice(11, 16);
        setEditingSlot(slot);
        editSlotForm.setData({
            name: slot.name,
            start_time: startTime,
            end_time: endTime,
            base_fee_bdt: String(Math.round(slot.base_fee_poisha / 100 * 100) / 100),
            notes: slot.notes || '',
        });
    };

    const submitEditSlot = (e) => {
        e.preventDefault();
        if (!editingSlot) return;
        editSlotForm.put(route('admin.slots.update', editingSlot.id), {
            onSuccess: () => setEditingSlot(null),
        });
    };

    const updateSlotStatus = (slot, status) => {
        let block_reason = null;
        if (status === 'blocked') {
            block_reason = window.prompt('Optional block reason:', slot.block_reason || 'Maintenance / Private Hold');
            if (block_reason === null) return;
        }
        router.patch(route('admin.slots.status', slot.id), { status, block_reason }, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Calendar & Slots"
            actions={
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setTab('calendar')}
                        className={`rounded-lg px-3.5 py-2 text-sm font-medium border transition ${
                            tab === 'calendar'
                                ? 'bg-emerald-900 text-white border-emerald-900'
                                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                        }`}
                    >
                        Calendar & Dated Slots
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('generator')}
                        className={`rounded-lg px-3.5 py-2 text-sm font-medium border transition ${
                            tab === 'generator'
                                ? 'bg-emerald-900 text-white border-emerald-900'
                                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                        }`}
                    >
                        Bulk Assign & Custom Slot
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('templates')}
                        className={`rounded-lg px-3.5 py-2 text-sm font-medium border transition ${
                            tab === 'templates'
                                ? 'bg-emerald-900 text-white border-emerald-900'
                                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                        }`}
                    >
                        Slot Templates ({templates.length})
                    </button>
                </div>
            }
        >
            <Head title="Calendar & Slots" />

            {tab === 'calendar' && (
                <div className="space-y-6">
                    {/* Filters */}
                    <form
                        onSubmit={applyFilters}
                        className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
                    >
                        <div>
                            <label className="block text-xs font-semibold text-stone-600">Month</label>
                            <input
                                type="month"
                                value={filterState.month}
                                onChange={(e) => setFilterState({ ...filterState, month: e.target.value, date: '' })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-stone-600">Exact Date (optional)</label>
                            <input
                                type="date"
                                value={filterState.date}
                                onChange={(e) => setFilterState({ ...filterState, date: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-stone-600">Slot Template</label>
                            <select
                                value={filterState.slot_template_id}
                                onChange={(e) => setFilterState({ ...filterState, slot_template_id: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                <option value="">All Templates</option>
                                {templates.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-stone-600">Status</label>
                            <select
                                value={filterState.status}
                                onChange={(e) => setFilterState({ ...filterState, status: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                <option value="">All Statuses</option>
                                <option value="available">Available</option>
                                <option value="pending">Pending Hold</option>
                                <option value="booked">Booked (Online/Confirmed)</option>
                                <option value="booked_offline">Booked Offline</option>
                                <option value="blocked">Blocked</option>
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="submit"
                                className="flex-1 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                Apply Filters
                            </button>
                            <button
                                type="button"
                                onClick={() => router.get(route('admin.slots.index'))}
                                className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-50"
                            >
                                Reset
                            </button>
                        </div>
                    </form>

                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
                        {/* Dated Slots Table */}
                        <div className="xl:col-span-3 rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                            <div className="border-b border-stone-200 px-5 py-3.5 flex items-center justify-between">
                                <div className="text-sm font-semibold text-stone-900">
                                    Dated Slots ({slots.length})
                                </div>
                                <span className="text-xs text-stone-500">
                                    Prices shown reflect live Pricing Rules precedence
                                </span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-stone-200 text-sm">
                                    <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                                        <tr>
                                            <th className="px-4 py-3">Date & Window</th>
                                            <th className="px-4 py-3">Slot</th>
                                            <th className="px-4 py-3">Resolved Fee & Source</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100">
                                        {slots.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-12 text-center text-stone-500">
                                                    No dated slots found for this period. Use "Bulk Assign & Custom Slot" to generate slots.
                                                </td>
                                            </tr>
                                        ) : (
                                            slots.map((slot) => (
                                                <tr key={slot.id} className="hover:bg-stone-50/60">
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <div className="font-medium text-stone-900">{slot.slot_date}</div>
                                                        <div className="text-xs text-stone-500 flex items-center gap-1">
                                                            <Clock className="h-3 w-3" />
                                                            <span>
                                                                {slot.start_time_label} – {slot.end_time_label}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="font-medium text-stone-900">{slot.name}</div>
                                                        {slot.active_booking && (
                                                            <div className="mt-0.5 text-xs text-stone-600">
                                                                <span className="font-mono font-semibold">{slot.active_booking.reference}</span>
                                                                {' • '}
                                                                {slot.active_booking.customer_name} ({slot.active_booking.event_type})
                                                            </div>
                                                        )}
                                                        {slot.block_reason && slot.admin_status === 'blocked' && (
                                                            <div className="mt-0.5 text-xs text-red-700">{slot.block_reason}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="font-semibold text-stone-900">
                                                            {slot.resolved_price_formatted}
                                                        </div>
                                                        <div className="text-[11px] text-stone-500">{slot.price_source_label}</div>
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                                                                STATUS_BADGES[slot.admin_status] || 'bg-stone-100 text-stone-700'
                                                            }`}
                                                        >
                                                            {slot.admin_status.replace('_', ' ')}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            {slot.admin_status === 'available' && (
                                                                <>
                                                                    <Link
                                                                        href={`${route('admin.bookings.index')}?create_slot_id=${slot.id}`}
                                                                        className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                                                                        title="Create manual booking"
                                                                    >
                                                                        + Book
                                                                    </Link>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSlotStatus(slot, 'booked_offline')}
                                                                        className="rounded border border-indigo-200 px-2 py-1 text-xs text-indigo-800 hover:bg-indigo-50"
                                                                        title="Mark Booked Offline"
                                                                    >
                                                                        <BookmarkCheck className="h-3.5 w-3.5" />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateSlotStatus(slot, 'blocked')}
                                                                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                                                        title="Block Slot"
                                                                    >
                                                                        <Ban className="h-3.5 w-3.5" />
                                                                    </button>
                                                                </>
                                                            )}
                                                            {(slot.admin_status === 'blocked' || slot.admin_status === 'booked_offline') && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateSlotStatus(slot, 'available')}
                                                                    className="inline-flex items-center gap-1 rounded border border-emerald-200 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                                                                >
                                                                    <Unlock className="h-3 w-3" />
                                                                    <span>Release</span>
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditSlot(slot)}
                                                                className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-100"
                                                                title="Edit slot"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (window.confirm(`Delete ${slot.name} on ${slot.slot_date}?`)) {
                                                                        router.delete(route('admin.slots.destroy', slot.id), {
                                                                            preserveScroll: true,
                                                                        });
                                                                    }
                                                                }}
                                                                className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                                                title="Delete slot"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Blocked Dates Sidebar */}
                        <div className="space-y-4">
                            <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
                                <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-1.5">
                                    <Lock className="h-4 w-4 text-red-600" />
                                    <span>Block Full Date</span>
                                </h3>
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        blockDateForm.post(route('admin.slots.block-date'), {
                                            onSuccess: () => blockDateForm.reset(),
                                        });
                                    }}
                                    className="mt-3 space-y-2.5"
                                >
                                    <input
                                        type="date"
                                        required
                                        value={blockDateForm.data.block_date}
                                        onChange={(e) => blockDateForm.setData('block_date', e.target.value)}
                                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Reason (e.g. Renovation)"
                                        value={blockDateForm.data.reason}
                                        onChange={(e) => blockDateForm.setData('reason', e.target.value)}
                                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <button
                                        type="submit"
                                        disabled={blockDateForm.processing}
                                        className="w-full rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800"
                                    >
                                        Block Date
                                    </button>
                                </form>

                                <div className="mt-4 border-t border-stone-200 pt-3">
                                    <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                                        Blocked Dates This Month
                                    </div>
                                    {blockedDates.length === 0 ? (
                                        <p className="text-xs text-stone-400">No full-date blocks in this month.</p>
                                    ) : (
                                        <ul className="space-y-2">
                                            {blockedDates.map((bd) => (
                                                <li
                                                    key={bd.id}
                                                    className="flex items-center justify-between rounded-lg bg-red-50 px-2.5 py-2 text-xs border border-red-100"
                                                >
                                                    <div>
                                                        <div className="font-semibold text-red-900">{bd.block_date}</div>
                                                        {bd.reason && <div className="text-red-700">{bd.reason}</div>}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.delete(route('admin.slots.unblock-date', bd.id), {
                                                                preserveScroll: true,
                                                            })
                                                        }
                                                        className="rounded bg-white px-2 py-1 text-[11px] font-medium text-stone-700 border border-stone-300 hover:bg-stone-50"
                                                    >
                                                        Unblock
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {tab === 'generator' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Bulk Generator */}
                    <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
                        <div>
                            <h2 className="text-lg font-semibold text-stone-900">
                                Assign Slot Template to Dates (With Preview)
                            </h2>
                            <p className="text-xs text-stone-500">
                                Creates independent dated slots in Asia/Dhaka time. Preview first to inspect overlaps or blocked dates.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-sm font-medium text-stone-700">Slot Template</label>
                                <select
                                    value={bulkForm.slot_template_id}
                                    onChange={(e) => {
                                        setBulkForm({ ...bulkForm, slot_template_id: e.target.value });
                                        setPreviewData(null);
                                    }}
                                    className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                >
                                    <option value="">Select template...</option>
                                    {templates.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name} ({t.start_time}–{t.end_time}
                                            {t.crosses_midnight ? ' +1d' : ''}) — {t.base_fee_formatted}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-700">Assignment Mode</label>
                                <select
                                    value={bulkForm.mode}
                                    onChange={(e) => {
                                        setBulkForm({ ...bulkForm, mode: e.target.value });
                                        setPreviewData(null);
                                    }}
                                    className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                >
                                    <option value="single">Single Date</option>
                                    <option value="range">Every Day in Date Range</option>
                                    <option value="weekdays">Selected Weekdays in Date Range</option>
                                </select>
                            </div>
                        </div>

                        {bulkForm.mode === 'single' ? (
                            <div className="max-w-xs">
                                <label className="block text-sm font-medium text-stone-700">Date</label>
                                <input
                                    type="date"
                                    value={bulkForm.single_date}
                                    onChange={(e) => {
                                        setBulkForm({ ...bulkForm, single_date: e.target.value });
                                        setPreviewData(null);
                                    }}
                                    className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-sm font-medium text-stone-700">Start Date</label>
                                        <input
                                            type="date"
                                            value={bulkForm.start_date}
                                            onChange={(e) => {
                                                setBulkForm({ ...bulkForm, start_date: e.target.value });
                                                setPreviewData(null);
                                            }}
                                            className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-stone-700">End Date</label>
                                        <input
                                            type="date"
                                            value={bulkForm.end_date}
                                            onChange={(e) => {
                                                setBulkForm({ ...bulkForm, end_date: e.target.value });
                                                setPreviewData(null);
                                            }}
                                            className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </div>
                                {bulkForm.mode === 'weekdays' && (
                                    <div>
                                        <label className="block text-sm font-medium text-stone-700 mb-1.5">
                                            Weekdays
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                            {WEEKDAYS.map((w) => {
                                                const active = bulkForm.weekdays.includes(w.iso);
                                                return (
                                                    <button
                                                        key={w.iso}
                                                        type="button"
                                                        onClick={() => toggleWeekday(w.iso)}
                                                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                                                            active
                                                                ? 'bg-emerald-900 text-white border-emerald-900'
                                                                : 'bg-white text-stone-700 border-stone-300'
                                                        }`}
                                                    >
                                                        {w.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {previewError && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                                {previewError}
                            </div>
                        )}

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={handlePreviewBulk}
                                disabled={previewLoading}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100"
                            >
                                <Eye className="h-4 w-4" />
                                <span>{previewLoading ? 'Generating Preview...' : 'Preview Dates'}</span>
                            </button>
                            {previewData && previewData.create_count > 0 && (
                                <button
                                    type="button"
                                    onClick={handleApplyBulk}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>Create {previewData.create_count} Dated Slot(s)</span>
                                </button>
                            )}
                        </div>

                        {previewData && (
                            <div className="border-t border-stone-200 pt-4">
                                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-stone-700">
                                    <span>
                                        Preview: {previewData.create_count} to create, {previewData.skip_count} skipped
                                    </span>
                                </div>
                                <div className="max-h-64 overflow-y-auto rounded-lg border border-stone-200">
                                    <table className="min-w-full divide-y divide-stone-200 text-xs">
                                        <thead className="bg-stone-50 text-left text-stone-500">
                                            <tr>
                                                <th className="px-3 py-2">Date</th>
                                                <th className="px-3 py-2">Start → End (Asia/Dhaka)</th>
                                                <th className="px-3 py-2">Result</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-stone-100">
                                            {previewData.preview.map((row) => (
                                                <tr key={row.date}>
                                                    <td className="px-3 py-2 font-medium">
                                                        {row.date} ({row.weekday})
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {row.start_at} → {row.end_at}
                                                        {row.crosses_midnight && (
                                                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                                                After midnight
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {row.action === 'create' ? (
                                                            <span className="text-emerald-700 font-semibold">
                                                                Will create{row.is_date_blocked ? ' (blocked date)' : ''}
                                                            </span>
                                                        ) : (
                                                            <span className="text-stone-500">{row.reason}</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* One-off Custom Dated Slot */}
                    <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                        <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-emerald-800" />
                            <span>Add One-Off Custom Slot</span>
                        </h3>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                customSlotForm.post(route('admin.slots.custom.store'), {
                                    onSuccess: () => customSlotForm.reset(),
                                });
                            }}
                            className="space-y-3"
                        >
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Date</label>
                                <input
                                    type="date"
                                    required
                                    value={customSlotForm.data.slot_date}
                                    onChange={(e) => customSlotForm.setData('slot_date', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Slot Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Custom Late Reception"
                                    value={customSlotForm.data.name}
                                    onChange={(e) => customSlotForm.setData('name', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Start</label>
                                    <input
                                        type="time"
                                        required
                                        value={customSlotForm.data.start_time}
                                        onChange={(e) => customSlotForm.setData('start_time', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">End</label>
                                    <input
                                        type="time"
                                        required
                                        value={customSlotForm.data.end_time}
                                        onChange={(e) => customSlotForm.setData('end_time', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                            </div>
                            {customSlotForm.errors.start_time && (
                                <p className="text-xs text-red-600">{customSlotForm.errors.start_time}</p>
                            )}
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Base Fee (BDT)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={customSlotForm.data.base_fee_bdt}
                                    onChange={(e) => customSlotForm.setData('base_fee_bdt', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={customSlotForm.processing}
                                className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                Create Custom Slot
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {tab === 'templates' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                        <div className="border-b border-stone-200 px-5 py-3.5 text-sm font-semibold text-stone-900">
                            Reusable Slot Templates
                        </div>
                        <table className="min-w-full divide-y divide-stone-200 text-sm">
                            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                                <tr>
                                    <th className="px-4 py-3">Template</th>
                                    <th className="px-4 py-3">Hours</th>
                                    <th className="px-4 py-3">Base Fee</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {templates.map((t) => (
                                    <tr key={t.id}>
                                        <td className="px-4 py-3 font-medium text-stone-900">{t.name}</td>
                                        <td className="px-4 py-3 text-xs text-stone-600">
                                            {t.start_time} – {t.end_time}
                                            {t.crosses_midnight && (
                                                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                                    +1d
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-semibold">{t.base_fee_formatted}</td>
                                        <td className="px-4 py-3 text-xs">
                                            {t.is_active ? 'Active' : 'Inactive'}
                                        </td>
                                        <td className="px-4 py-3 text-right space-x-2">
                                            <button
                                                type="button"
                                                onClick={() => startEditTemplate(t)}
                                                className="text-xs font-medium text-emerald-800 hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Delete template "${t.name}"?`)) {
                                                        router.delete(route('admin.slots.templates.destroy', t.id));
                                                    }
                                                }}
                                                className="text-xs font-medium text-red-700 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                            <Plus className="h-4 w-4 text-emerald-800" />
                            <span>{editingTemplate ? `Edit: ${editingTemplate.name}` : 'New Slot Template'}</span>
                        </h3>
                        <form onSubmit={submitTemplate} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Template Name</label>
                                <input
                                    type="text"
                                    required
                                    value={templateForm.data.name}
                                    onChange={(e) => templateForm.setData('name', e.target.value)}
                                    placeholder="e.g. Evening Gala"
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Start Time</label>
                                    <input
                                        type="time"
                                        required
                                        value={templateForm.data.start_time}
                                        onChange={(e) => templateForm.setData('start_time', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">End Time</label>
                                    <input
                                        type="time"
                                        required
                                        value={templateForm.data.end_time}
                                        onChange={(e) => templateForm.setData('end_time', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                            </div>
                            <p className="text-[11px] text-stone-500">
                                If End Time is earlier than or equal to Start Time (e.g. 19:00 to 01:00), it automatically extends past midnight.
                            </p>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Base Venue Fee (BDT)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={templateForm.data.base_fee_bdt}
                                    onChange={(e) => templateForm.setData('base_fee_bdt', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <label className="flex items-center gap-2 text-xs text-stone-700">
                                <input
                                    type="checkbox"
                                    checked={templateForm.data.is_active}
                                    onChange={(e) => templateForm.setData('is_active', e.target.checked)}
                                />
                                <span>Active</span>
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    disabled={templateForm.processing}
                                    className="flex-1 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    {editingTemplate ? 'Update Template' : 'Create Template'}
                                </button>
                                {editingTemplate && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingTemplate(null);
                                            templateForm.reset();
                                        }}
                                        className="rounded-lg border border-stone-300 px-3 py-2 text-xs text-stone-700"
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Dated Slot Modal */}
            {editingSlot && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-semibold text-stone-900">
                            Edit Dated Slot ({editingSlot.slot_date})
                        </h3>
                        <form onSubmit={submitEditSlot} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Slot Name</label>
                                <input
                                    type="text"
                                    required
                                    value={editSlotForm.data.name}
                                    onChange={(e) => editSlotForm.setData('name', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Start Time</label>
                                    <input
                                        type="time"
                                        required
                                        value={editSlotForm.data.start_time}
                                        onChange={(e) => editSlotForm.setData('start_time', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">End Time</label>
                                    <input
                                        type="time"
                                        required
                                        value={editSlotForm.data.end_time}
                                        onChange={(e) => editSlotForm.setData('end_time', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Base Fee (BDT)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={editSlotForm.data.base_fee_bdt}
                                    onChange={(e) => editSlotForm.setData('base_fee_bdt', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Notes</label>
                                <textarea
                                    rows={2}
                                    value={editSlotForm.data.notes}
                                    onChange={(e) => editSlotForm.setData('notes', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingSlot(null)}
                                    className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={editSlotForm.processing}
                                    className="rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
