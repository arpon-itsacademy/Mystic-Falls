import React, { useEffect, useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import PublicLayout from '@/Layouts/PublicLayout';
import { formatBdt } from '@/lib/money';
import {
    Calendar,
    Clock,
    CheckCircle2,
    Users,
    Sparkles,
    UtensilsCrossed,
    AlertTriangle,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';

const PUBLIC_STATUS_BADGE = {
    available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    booked: 'bg-stone-200 text-stone-700 border-stone-300',
    unavailable: 'bg-red-50 text-red-700 border-red-200',
};

const PUBLIC_STATUS_LABEL = {
    available: 'Available',
    pending: 'Pending',
    booked: 'Booked',
    unavailable: 'Unavailable',
};

function makeIdempotencyKey() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `mf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function Booking({
    venue,
    month: initialMonth,
    slots: initialSlots,
    decorationPackages,
    cateringMenus,
    cateringCategories,
    optionalExtras,
    initialSlotId,
}) {
    const [month, setMonth] = useState(initialMonth);
    const [slots, setSlots] = useState(initialSlots || []);
    const [loadingCalendar, setLoadingCalendar] = useState(false);

    const uniqueDates = useMemo(() => {
        const map = new Map();
        slots.forEach((s) => {
            if (!map.has(s.slot_date)) {
                map.set(s.slot_date, []);
            }
            map.get(s.slot_date).push(s);
        });
        return Array.from(map.entries());
    }, [slots]);

    const initialSlot = slots.find((s) => s.id === initialSlotId && s.public_status === 'available') || null;
    const [selectedDate, setSelectedDate] = useState(initialSlot?.slot_date || uniqueDates[0]?.[0] || '');
    const [selectedSlotId, setSelectedSlotId] = useState(initialSlot?.id || null);
    const [step, setStep] = useState(initialSlot ? 2 : 1);

    const [eventType, setEventType] = useState('Wedding Reception');
    const [guestCount, setGuestCount] = useState(200);

    const [decorationMode, setDecorationMode] = useState('own');
    const [decorationPackageId, setDecorationPackageId] = useState(decorationPackages[0]?.id || null);

    const [cateringMode, setCateringMode] = useState('own');
    const [cateringMenuId, setCateringMenuId] = useState(cateringMenus[0]?.id || null);
    const [cateringAddonIds, setCateringAddonIds] = useState([]);
    const [cateringCustomIds, setCateringCustomIds] = useState([]);
    const [extraIds, setExtraIds] = useState([]);

    const [quote, setQuote] = useState(null);
    const [quoteLoading, setQuoteLoading] = useState(false);
    const [quoteError, setQuoteError] = useState('');

    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [customerNotes, setCustomerNotes] = useState('');
    const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [priceChangedNotice, setPriceChangedNotice] = useState('');

    const daySlots = useMemo(
        () => slots.filter((s) => s.slot_date === selectedDate),
        [slots, selectedDate]
    );

    const selectedSlot = useMemo(
        () => slots.find((s) => s.id === selectedSlotId) || null,
        [slots, selectedSlotId]
    );

    const changeMonth = async (newMonth) => {
        setMonth(newMonth);
        setLoadingCalendar(true);
        try {
            const res = await axios.get(route('public.availability.data'), { params: { month: newMonth } });
            setSlots(res.data.slots || []);
            const firstDate = res.data.slots?.[0]?.slot_date || '';
            setSelectedDate(firstDate);
            setSelectedSlotId(null);
        } finally {
            setLoadingCalendar(false);
        }
    };

    const checkTierEligibility = (tiers, basePoisha, count) => {
        if (!tiers || tiers.length === 0) {
            return { eligible: true, pricePoisha: basePoisha, reason: null };
        }
        const match = tiers.find(
            (t) => count >= t.min_guests && (t.max_guests === null || count <= t.max_guests)
        );
        const min = Math.min(...tiers.map((t) => t.min_guests));
        const hasUnbounded = tiers.some((t) => t.max_guests === null);
        const max = hasUnbounded ? null : Math.max(...tiers.map((t) => t.max_guests));
        if (!match) {
            return {
                eligible: false,
                pricePoisha: basePoisha,
                reason: `Available for ${min}–${max ?? '∞'} guests`,
            };
        }
        return { eligible: true, pricePoisha: match.price_per_person_poisha, reason: null };
    };

    const refreshQuote = async () => {
        if (!selectedSlotId) return null;
        setQuoteLoading(true);
        setQuoteError('');
        try {
            const res = await axios.post(route('public.quote'), {
                venue_slot_id: selectedSlotId,
                guest_count: Number(guestCount) || 1,
                decoration_mode: decorationMode,
                decoration_package_id: decorationMode === 'package' ? decorationPackageId : null,
                catering_mode: cateringMode,
                catering_menu_id: cateringMode === 'preset' ? cateringMenuId : null,
                catering_addon_item_ids: cateringMode === 'preset' ? cateringAddonIds : [],
                catering_custom_item_ids: cateringMode === 'custom' ? cateringCustomIds : [],
                extra_ids: extraIds,
            });
            setQuote(res.data.quote);
            return res.data.quote;
        } catch (err) {
            setQuoteError(err.response?.data?.message || 'Unable to compute quote for this selection.');
            setQuote(null);
            return null;
        } finally {
            setQuoteLoading(false);
        }
    };

    useEffect(() => {
        if (step >= 5 && selectedSlotId) {
            refreshQuote();
        }
    }, [step]);

    const handleSubmitBooking = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setSubmitError('');
        setFieldErrors({});
        setPriceChangedNotice('');

        try {
            const res = await axios.post(route('public.bookings.store'), {
                venue_slot_id: selectedSlotId,
                guest_count: Number(guestCount) || 1,
                event_type: eventType,
                decoration_mode: decorationMode,
                decoration_package_id: decorationMode === 'package' ? decorationPackageId : null,
                catering_mode: cateringMode,
                catering_menu_id: cateringMode === 'preset' ? cateringMenuId : null,
                catering_addon_item_ids: cateringMode === 'preset' ? cateringAddonIds : [],
                catering_custom_item_ids: cateringMode === 'custom' ? cateringCustomIds : [],
                extra_ids: extraIds,
                customer_name: customerName,
                customer_phone: customerPhone,
                customer_email: customerEmail || null,
                customer_notes: customerNotes || null,
                idempotency_key: idempotencyKey,
                expected_quote_hash: quote?.quote_hash || null,
            });

            window.location.href = res.data.booking.redirect_url;
        } catch (err) {
            const status = err.response?.status;
            const data = err.response?.data || {};

            if (status === 409 && data.code === 'price_changed') {
                setQuote(data.updated_quote);
                setPriceChangedNotice(data.message);
                setIdempotencyKey(makeIdempotencyKey());
            } else if (status === 409 && data.code === 'slot_unavailable') {
                setSubmitError(data.message);
                if (Array.isArray(data.refreshed_slots)) {
                    setSlots((prev) =>
                        prev.map((s) => data.refreshed_slots.find((rs) => rs.id === s.id) || s)
                    );
                }
                setSelectedSlotId(null);
                setStep(1);
            } else if (status === 422) {
                setFieldErrors(data.errors || {});
                setSubmitError(data.message || 'Please review the highlighted fields.');
            } else {
                setSubmitError(data.message || 'Unable to submit booking right now. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const selectedPresetMenu = cateringMenus.find((m) => m.id === Number(cateringMenuId));

    return (
        <PublicLayout>
            <Head title="Availability & Booking" />

            <div className="bg-emerald-950 text-white py-12 px-4">
                <div className="mx-auto max-w-6xl">
                    <div className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                        Reservations • Asia/Dhaka • BDT (৳)
                    </div>
                    <h1 className="mt-2 font-heading text-3xl sm:text-5xl font-bold">
                        Check Availability & Request a Booking
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm sm:text-base text-emerald-100/80">
                        Select an open date and time slot, customize your decoration and catering, review your live itemized quote, and reserve your hold without creating an account.
                    </p>
                </div>
            </div>

            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                {/* Stepper */}
                <div className="mb-8 flex flex-wrap gap-2">
                    {[
                        [1, '1. Date & Slot'],
                        [2, '2. Event & Facilities'],
                        [3, '3. Decoration'],
                        [4, '4. Catering & Extras'],
                        [5, '5. Quote & Details'],
                    ].map(([num, label]) => (
                        <button
                            key={num}
                            type="button"
                            disabled={num > 1 && !selectedSlot}
                            onClick={() => setStep(num)}
                            className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition ${
                                step === num
                                    ? 'bg-emerald-900 text-white border-emerald-900'
                                    : num < step
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                    : 'bg-white text-stone-500 border-stone-200 disabled:opacity-50'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {submitError && (
                    <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                        <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                        <span>{submitError}</span>
                    </div>
                )}

                {/* STEP 1: Calendar & Slots */}
                {step === 1 && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="font-semibold text-stone-900 flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-emerald-800" />
                                    <span>Select Month & Date</span>
                                </h2>
                            </div>
                            <input
                                type="month"
                                value={month}
                                onChange={(e) => changeMonth(e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm mb-4"
                            />
                            {loadingCalendar ? (
                                <p className="text-sm text-stone-500 py-6 text-center">Loading calendar...</p>
                            ) : uniqueDates.length === 0 ? (
                                <p className="text-sm text-stone-500 py-6 text-center">
                                    No scheduled slots published for this month yet.
                                </p>
                            ) : (
                                <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                                    {uniqueDates.map(([dateStr, list]) => {
                                        const hasAvailable = list.some((s) => s.public_status === 'available');
                                        return (
                                            <button
                                                key={dateStr}
                                                type="button"
                                                onClick={() => setSelectedDate(dateStr)}
                                                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                                                    selectedDate === dateStr
                                                        ? 'border-emerald-800 bg-emerald-50 text-emerald-950 font-semibold'
                                                        : 'border-stone-200 bg-white hover:bg-stone-50'
                                                }`}
                                            >
                                                <span>{dateStr}</span>
                                                <span
                                                    className={`text-xs font-medium ${
                                                        hasAvailable ? 'text-emerald-700' : 'text-stone-400'
                                                    }`}
                                                >
                                                    {list.filter((s) => s.public_status === 'available').length} open / {list.length}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
                            <h2 className="text-lg font-semibold text-stone-900">
                                {selectedDate ? `Time Slots on ${selectedDate}` : 'Select a date to view slots'}
                            </h2>
                            <p className="text-xs text-stone-500 mt-0.5">
                                Available slots can be reserved immediately. Pending slots are temporarily held during admin review.
                            </p>

                            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {daySlots.length === 0 ? (
                                    <div className="sm:col-span-2 rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
                                        No slots listed for this date.
                                    </div>
                                ) : (
                                    daySlots.map((slot) => {
                                        const isOpen = slot.public_status === 'available';
                                        return (
                                            <div
                                                key={slot.id}
                                                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                                                    isOpen
                                                        ? 'border-stone-200 bg-white hover:border-emerald-700/60'
                                                        : 'border-stone-200 bg-stone-50/70 opacity-80'
                                                }`}
                                            >
                                                <div>
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h3 className="font-semibold text-stone-900">{slot.name}</h3>
                                                        <span
                                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                PUBLIC_STATUS_BADGE[slot.public_status] || ''
                                                            }`}
                                                        >
                                                            {PUBLIC_STATUS_LABEL[slot.public_status] || slot.public_status}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-600">
                                                        <Clock className="h-3.5 w-3.5 text-amber-700" />
                                                        <span>
                                                            {slot.start_time_label} – {slot.end_time_label}
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 text-lg font-bold text-emerald-950">
                                                        {slot.resolved_price_formatted}
                                                        <span className="ml-1 text-xs font-normal text-stone-500">
                                                            venue hire
                                                        </span>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    disabled={!isOpen}
                                                    onClick={() => {
                                                        setSelectedSlotId(slot.id);
                                                        setStep(2);
                                                    }}
                                                    className={`w-full rounded-lg px-4 py-2 text-sm font-semibold transition ${
                                                        isOpen
                                                            ? 'bg-emerald-900 text-white hover:bg-emerald-800'
                                                            : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                                                    }`}
                                                >
                                                    {isOpen ? 'Select Slot & Continue' : PUBLIC_STATUS_LABEL[slot.public_status]}
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* STEP 2: Facilities & Event Basics */}
                {step === 2 && selectedSlot && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
                            <h2 className="text-xl font-semibold text-stone-900">Event Details & Venue Facilities</h2>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-stone-700">Event Type</label>
                                    <input
                                        type="text"
                                        required
                                        value={eventType}
                                        onChange={(e) => setEventType(e.target.value)}
                                        placeholder="Wedding, Reception, Corporate Dinner..."
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-stone-700">Estimated Guest Count</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="5000"
                                        required
                                        value={guestCount}
                                        onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                    />
                                    {venue?.seated_capacity && guestCount > venue.seated_capacity && (
                                        <p className="mt-1 text-xs text-amber-700">
                                            Note: Seated dining capacity is {venue.seated_capacity} guests (standing {venue.standing_capacity}).
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="border-t border-stone-200 pt-4">
                                <h3 className="text-sm font-semibold text-stone-900 mb-3">
                                    Included Venue Specifications & Facilities
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-center">
                                    <div className="rounded-xl bg-stone-50 p-3 border border-stone-200">
                                        <div className="text-lg font-bold text-emerald-950">
                                            {venue?.floor_area_sqft?.toLocaleString() || '—'}
                                        </div>
                                        <div className="text-[11px] text-stone-500">Sq Ft Area</div>
                                    </div>
                                    <div className="rounded-xl bg-stone-50 p-3 border border-stone-200">
                                        <div className="text-lg font-bold text-emerald-950">{venue?.table_count || '—'}</div>
                                        <div className="text-[11px] text-stone-500">Tables</div>
                                    </div>
                                    <div className="rounded-xl bg-stone-50 p-3 border border-stone-200">
                                        <div className="text-lg font-bold text-emerald-950">
                                            {venue?.seated_capacity || '—'}
                                        </div>
                                        <div className="text-[11px] text-stone-500">Seated Dining</div>
                                    </div>
                                    <div className="rounded-xl bg-stone-50 p-3 border border-stone-200">
                                        <div className="text-lg font-bold text-emerald-950">
                                            {venue?.standing_capacity || '—'}
                                        </div>
                                        <div className="text-[11px] text-stone-500">Max Standing</div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {(venue?.facilities || []).map((f, idx) => (
                                        <div key={idx} className="rounded-lg border border-stone-200 p-3 text-xs">
                                            <div className="font-semibold text-stone-900">{f.name}</div>
                                            {f.description && <div className="mt-0.5 text-stone-500">{f.description}</div>}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-between pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span>Change Slot</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStep(3)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    <span>Continue to Decoration</span>
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <SlotSummaryCard slot={selectedSlot} guestCount={guestCount} />
                    </div>
                )}

                {/* STEP 3: Decoration */}
                {step === 3 && selectedSlot && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
                            <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
                                <Sparkles className="h-5 w-5 text-amber-700" />
                                <span>Decoration Options</span>
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setDecorationMode('own')}
                                    className={`rounded-xl border p-4 text-left transition ${
                                        decorationMode === 'own'
                                            ? 'border-emerald-800 bg-emerald-50/70 ring-1 ring-emerald-800'
                                            : 'border-stone-200 hover:bg-stone-50'
                                    }`}
                                >
                                    <div className="font-semibold text-stone-900">Bring Your Own Decoration</div>
                                    <p className="mt-1 text-xs text-stone-600">
                                        Arrange your own external decorator (৳0 venue decoration fee).
                                    </p>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDecorationMode('package')}
                                    className={`rounded-xl border p-4 text-left transition ${
                                        decorationMode === 'package'
                                            ? 'border-emerald-800 bg-emerald-50/70 ring-1 ring-emerald-800'
                                            : 'border-stone-200 hover:bg-stone-50'
                                    }`}
                                >
                                    <div className="font-semibold text-stone-900">Mystic Falls Decoration Package</div>
                                    <p className="mt-1 text-xs text-stone-600">
                                        Choose from curated stage, lighting, and floral themes.
                                    </p>
                                </button>
                            </div>

                            {decorationMode === 'package' && (
                                <div className="space-y-3">
                                    {decorationPackages.length === 0 ? (
                                        <p className="text-sm text-stone-500">No decoration packages published yet.</p>
                                    ) : (
                                        decorationPackages.map((pkg) => (
                                            <label
                                                key={pkg.id}
                                                className={`block rounded-xl border p-4 cursor-pointer transition ${
                                                    Number(decorationPackageId) === pkg.id
                                                        ? 'border-emerald-800 bg-emerald-50/60'
                                                        : 'border-stone-200 hover:bg-stone-50'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-start gap-2.5">
                                                        <input
                                                            type="radio"
                                                            name="decoration_package"
                                                            checked={Number(decorationPackageId) === pkg.id}
                                                            onChange={() => setDecorationPackageId(pkg.id)}
                                                            className="mt-1"
                                                        />
                                                        <div>
                                                            <div className="font-semibold text-stone-900">{pkg.name}</div>
                                                            {pkg.description && (
                                                                <p className="text-xs text-stone-600 mt-0.5">{pkg.description}</p>
                                                            )}
                                                            {pkg.included_services?.length > 0 && (
                                                                <ul className="mt-2 flex flex-wrap gap-1.5">
                                                                    {pkg.included_services.map((s, i) => (
                                                                        <li
                                                                            key={i}
                                                                            className="rounded bg-white border border-stone-200 px-2 py-0.5 text-[11px] text-stone-700"
                                                                        >
                                                                            {s}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="font-bold text-emerald-950 shrink-0">
                                                        {pkg.price_formatted}
                                                    </div>
                                                </div>
                                            </label>
                                        ))
                                    )}
                                </div>
                            )}

                            <div className="flex justify-between pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep(2)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span>Back</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStep(4)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    <span>Continue to Catering</span>
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <SlotSummaryCard slot={selectedSlot} guestCount={guestCount} />
                    </div>
                )}

                {/* STEP 4: Catering & Extras */}
                {step === 4 && selectedSlot && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
                            <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
                                <UtensilsCrossed className="h-5 w-5 text-amber-700" />
                                <span>Catering & Optional Extras ({guestCount} Guests)</span>
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {[
                                    ['own', 'Own Catering', 'External caterer (৳0)'],
                                    ['preset', 'Preset Menu', 'Curated per-person package'],
                                    ['custom', 'Custom Menu', 'Pick individual dishes'],
                                ].map(([mode, title, desc]) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => setCateringMode(mode)}
                                        className={`rounded-xl border p-4 text-left transition ${
                                            cateringMode === mode
                                                ? 'border-emerald-800 bg-emerald-50/70 ring-1 ring-emerald-800'
                                                : 'border-stone-200 hover:bg-stone-50'
                                        }`}
                                    >
                                        <div className="font-semibold text-stone-900">{title}</div>
                                        <div className="mt-1 text-xs text-stone-600">{desc}</div>
                                    </button>
                                ))}
                            </div>

                            {cateringMode === 'preset' && (
                                <div className="space-y-4">
                                    {cateringMenus.map((menu) => {
                                        const tier = checkTierEligibility(
                                            menu.tiers,
                                            menu.base_price_per_person_poisha,
                                            guestCount
                                        );
                                        const isSelected = Number(cateringMenuId) === menu.id;
                                        return (
                                            <div
                                                key={menu.id}
                                                className={`rounded-xl border p-4 ${
                                                    !tier.eligible
                                                        ? 'border-stone-200 bg-stone-50 opacity-70'
                                                        : isSelected
                                                        ? 'border-emerald-800 bg-emerald-50/50'
                                                        : 'border-stone-200'
                                                }`}
                                            >
                                                <label className="flex items-start justify-between gap-3 cursor-pointer">
                                                    <div className="flex items-start gap-2.5">
                                                        <input
                                                            type="radio"
                                                            name="catering_menu"
                                                            disabled={!tier.eligible}
                                                            checked={isSelected}
                                                            onChange={() => {
                                                                setCateringMenuId(menu.id);
                                                                setCateringAddonIds([]);
                                                            }}
                                                            className="mt-1"
                                                        />
                                                        <div>
                                                            <div className="font-semibold text-stone-900">{menu.name}</div>
                                                            {menu.description && (
                                                                <p className="text-xs text-stone-600">{menu.description}</p>
                                                            )}
                                                            {!tier.eligible && (
                                                                <p className="mt-1 text-xs font-semibold text-red-700">
                                                                    Unavailable for {guestCount} guests — {tier.reason}
                                                                </p>
                                                            )}
                                                            {menu.included_items.length > 0 && (
                                                                <div className="mt-2 text-xs text-stone-600">
                                                                    <span className="font-semibold">Included:</span>{' '}
                                                                    {menu.included_items.map((i) => i.name).join(', ')}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <div className="font-bold text-emerald-950">
                                                            {formatBdt(tier.pricePoisha)} / guest
                                                        </div>
                                                        <div className="text-[11px] text-stone-500">
                                                            {formatBdt(tier.pricePoisha * guestCount)} est.
                                                        </div>
                                                    </div>
                                                </label>

                                                {isSelected && tier.eligible && menu.addon_items.length > 0 && (
                                                    <div className="mt-3 border-t border-stone-200 pt-3">
                                                        <div className="text-xs font-semibold text-stone-700 mb-2">
                                                            Optional Menu Add-ons (per guest)
                                                        </div>
                                                        <div className="flex flex-wrap gap-2">
                                                            {menu.addon_items.map((addon) => (
                                                                <label
                                                                    key={addon.id}
                                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs cursor-pointer"
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={cateringAddonIds.includes(addon.id)}
                                                                        onChange={(e) =>
                                                                            setCateringAddonIds((prev) =>
                                                                                e.target.checked
                                                                                    ? [...prev, addon.id]
                                                                                    : prev.filter((id) => id !== addon.id)
                                                                            )
                                                                        }
                                                                    />
                                                                    <span>
                                                                        {addon.name} (+{addon.price_formatted})
                                                                    </span>
                                                                </label>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {cateringMode === 'custom' && (
                                <div className="space-y-4">
                                    {cateringCategories.map((cat) => (
                                        <div key={cat.id}>
                                            <h3 className="text-sm font-semibold text-stone-900 mb-2">{cat.name}</h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {cat.items.map((item) => {
                                                    const tier = checkTierEligibility(
                                                        item.tiers,
                                                        item.price_per_person_poisha,
                                                        guestCount
                                                    );
                                                    return (
                                                        <label
                                                            key={item.id}
                                                            className={`flex items-start justify-between gap-2 rounded-lg border p-3 text-xs ${
                                                                tier.eligible
                                                                    ? 'border-stone-200 cursor-pointer hover:bg-stone-50'
                                                                    : 'border-stone-200 bg-stone-50 opacity-60'
                                                            }`}
                                                        >
                                                            <div className="flex items-start gap-2">
                                                                <input
                                                                    type="checkbox"
                                                                    disabled={!tier.eligible}
                                                                    checked={cateringCustomIds.includes(item.id)}
                                                                    onChange={(e) =>
                                                                        setCateringCustomIds((prev) =>
                                                                            e.target.checked
                                                                                ? [...prev, item.id]
                                                                                : prev.filter((id) => id !== item.id)
                                                                        )
                                                                    }
                                                                    className="mt-0.5"
                                                                />
                                                                <div>
                                                                    <div className="font-semibold text-stone-900">{item.name}</div>
                                                                    {!tier.eligible && (
                                                                        <div className="text-red-700">{tier.reason}</div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="font-semibold text-emerald-900 shrink-0">
                                                                {formatBdt(tier.pricePoisha)}/head
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {optionalExtras.length > 0 && (
                                <div className="border-t border-stone-200 pt-4">
                                    <h3 className="text-sm font-semibold text-stone-900 mb-2">Optional Extras</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {optionalExtras.map((ex) => (
                                            <label
                                                key={ex.id}
                                                className="flex items-center justify-between rounded-lg border border-stone-200 p-3 text-xs cursor-pointer"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={extraIds.includes(ex.id)}
                                                        onChange={(e) =>
                                                            setExtraIds((prev) =>
                                                                e.target.checked
                                                                    ? [...prev, ex.id]
                                                                    : prev.filter((id) => id !== ex.id)
                                                            )
                                                        }
                                                    />
                                                    <span className="font-medium text-stone-900">{ex.name}</span>
                                                </div>
                                                <span className="font-semibold text-emerald-900">
                                                    {ex.pricing_type === 'percentage_of_subtotal'
                                                        ? `${(ex.percentage_bps / 100).toFixed(1)}%`
                                                        : ex.pricing_type === 'per_guest'
                                                        ? `${ex.amount_formatted}/guest`
                                                        : ex.amount_formatted}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-between pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep(3)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span>Back</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStep(5)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    <span>Review Quote & Submit</span>
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <SlotSummaryCard slot={selectedSlot} guestCount={guestCount} />
                    </div>
                )}

                {/* STEP 5: Itemized Quote & Contact Details */}
                {step === 5 && selectedSlot && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                        <div className="lg:col-span-3 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
                            <h2 className="text-xl font-semibold text-stone-900">Your Contact Details</h2>
                            <p className="text-xs text-stone-500 mt-0.5">
                                No account needed. Submitting places a temporary hold while our team confirms your reservation.
                            </p>

                            {priceChangedNotice && (
                                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                                    <strong>Quote Updated:</strong> {priceChangedNotice}
                                </div>
                            )}

                            <form onSubmit={handleSubmitBooking} className="mt-5 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-stone-700">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                    />
                                    {fieldErrors.customer_name && (
                                        <p className="mt-1 text-xs text-red-600">{fieldErrors.customer_name[0]}</p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-stone-700">
                                            Bangladeshi Mobile Number
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="017XXXXXXXX"
                                            value={customerPhone}
                                            onChange={(e) => setCustomerPhone(e.target.value)}
                                            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                        />
                                        {fieldErrors.customer_phone && (
                                            <p className="mt-1 text-xs text-red-600">{fieldErrors.customer_phone[0]}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-stone-700">
                                            Email Address <span className="font-normal text-stone-400">(optional)</span>
                                        </label>
                                        <input
                                            type="email"
                                            value={customerEmail}
                                            onChange={(e) => setCustomerEmail(e.target.value)}
                                            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-stone-700">
                                        Additional Requests or Notes <span className="font-normal text-stone-400">(optional)</span>
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={customerNotes}
                                        onChange={(e) => setCustomerNotes(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                    />
                                </div>

                                <div className="flex items-center justify-between pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setStep(4)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                        <span>Back</span>
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting || quoteLoading || Boolean(quoteError)}
                                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                        <span>
                                            {submitting
                                                ? 'Submitting Request...'
                                                : priceChangedNotice
                                                ? 'Accept Updated Total & Submit'
                                                : 'Submit Booking Request'}
                                        </span>
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* Itemized Quote Card */}
                        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs h-fit">
                            <h3 className="text-base font-semibold text-stone-900 border-b border-stone-200 pb-3">
                                Itemized Quote
                            </h3>
                            {quoteLoading ? (
                                <p className="py-8 text-center text-sm text-stone-500">Calculating quote...</p>
                            ) : quoteError ? (
                                <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
                                    {quoteError}
                                </div>
                            ) : quote ? (
                                <div className="mt-4 space-y-3">
                                    <div className="divide-y divide-stone-100 text-sm">
                                        {quote.items.map((item, idx) => (
                                            <div key={idx} className="py-2 flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="font-medium text-stone-900">{item.title}</div>
                                                    {item.quantity > 1 && (
                                                        <div className="text-xs text-stone-500">
                                                            {item.quantity} × {formatBdt(item.unit_price_poisha)}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="font-semibold text-stone-900 shrink-0">
                                                    {formatBdt(item.total_price_poisha)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="border-t border-stone-200 pt-3 flex items-center justify-between">
                                        <span className="text-sm font-semibold text-stone-700">Grand Total</span>
                                        <span className="text-2xl font-bold text-emerald-950">
                                            {quote.grand_total_formatted}
                                        </span>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}

function SlotSummaryCard({ slot, guestCount }) {
    return (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs h-fit space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">Selected Slot</div>
            <div className="text-lg font-semibold text-stone-900">{slot.name}</div>
            <div className="text-sm text-stone-600">
                {slot.slot_date} • {slot.start_time_label} – {slot.end_time_label}
            </div>
            <div className="flex items-center gap-2 text-sm text-stone-700">
                <Users className="h-4 w-4 text-emerald-800" />
                <span>{guestCount} Guests</span>
            </div>
            <div className="border-t border-stone-200 pt-3 flex items-center justify-between text-sm">
                <span className="text-stone-600">Venue Fee</span>
                <span className="font-bold text-emerald-950">{slot.resolved_price_formatted}</span>
            </div>
        </div>
    );
}
