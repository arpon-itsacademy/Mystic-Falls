<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\InvalidQuoteException;
use App\Exceptions\SlotUnavailableException;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\BookingExtra;
use App\Models\BookingPayment;
use App\Models\CateringItem;
use App\Models\CateringMenu;
use App\Models\DecorationPackage;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class BookingController extends Controller
{
    public function __construct(
        private readonly AvailabilityService $availabilityService,
        private readonly BookingService $bookingService
    ) {
    }

    public function index(Request $request): Response
    {
        $this->availabilityService->expireStaleHolds();

        $search = trim((string) $request->string('search'));
        $status = trim((string) $request->string('status'));
        $paymentStatus = trim((string) $request->string('payment_status'));
        $date = trim((string) $request->string('date'));

        $bookings = Booking::query()
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('booking_reference', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_phone_normalized', 'like', "%{$search}%")
                        ->orWhere('customer_phone_raw', 'like', "%{$search}%")
                        ->orWhere('event_type', 'like', "%{$search}%");
                });
            })
            ->when($status !== '' && array_key_exists($status, Booking::STATUSES), fn ($q) => $q->where('status', $status))
            ->when($paymentStatus !== '' && array_key_exists($paymentStatus, Booking::PAYMENT_STATUSES), fn ($q) => $q->where('payment_status', $paymentStatus))
            ->when($date !== '', fn ($q) => $q->whereDate('slot_date', $date))
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Booking $b) => [
                'id' => $b->id,
                'booking_reference' => $b->booking_reference,
                'status' => $b->status,
                'status_label' => Booking::STATUSES[$b->status] ?? $b->status,
                'payment_status' => $b->payment_status,
                'payment_status_label' => Booking::PAYMENT_STATUSES[$b->payment_status] ?? $b->payment_status,
                'slot_date' => $b->slot_date->toDateString(),
                'slot_name' => $b->slot_name,
                'start_time_label' => $b->start_at->format('g:i A'),
                'end_time_label' => $b->end_at->format('g:i A'),
                'customer_name' => $b->customer_name,
                'customer_phone' => $b->customer_phone_normalized,
                'event_type' => $b->event_type,
                'guest_count' => $b->guest_count,
                'grand_total_poisha' => $b->grand_total_poisha,
                'grand_total_formatted' => Money::formatBdt($b->grand_total_poisha),
                'amount_paid_formatted' => Money::formatBdt($b->amount_paid_poisha),
                'hold_expires_at' => $b->hold_expires_at?->format('Y-m-d H:i'),
                'created_at' => $b->created_at?->format('Y-m-d H:i'),
            ]);

        $today = CarbonImmutable::now('Asia/Dhaka')->toDateString();
        $future = CarbonImmutable::now('Asia/Dhaka')->addMonths(6)->toDateString();
        $availableSlots = $this->availabilityService
            ->getCalendarSlots($today, $future, null, 'available', false)
            ->values();

        return Inertia::render('Admin/Bookings/Index', [
            'bookings' => $bookings,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'payment_status' => $paymentStatus,
                'date' => $date,
            ],
            'statuses' => Booking::STATUSES,
            'paymentStatuses' => Booking::PAYMENT_STATUSES,
            'availableSlots' => $availableSlots,
            'decorationPackages' => DecorationPackage::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'price_poisha']),
            'cateringMenus' => CateringMenu::query()->with(['guestTiers', 'menuItems.item:id,name,price_per_person_poisha'])->where('is_active', true)->orderBy('sort_order')->get(),
            'cateringItems' => CateringItem::query()->with('guestTiers')->where('is_active', true)->where('allow_custom_selection', true)->orderBy('sort_order')->get(),
            'extras' => BookingExtra::query()->where('is_active', true)->where('is_optional', true)->orderBy('sort_order')->get(),
            'preselectedSlotId' => $request->filled('create_slot_id') ? (int) $request->input('create_slot_id') : null,
        ]);
    }

    public function show(Booking $booking): Response
    {
        $this->availabilityService->expireStaleHolds();
        $booking->refresh();
        $booking->load(['items', 'payments.recordedBy:id,name', 'createdBy:id,name', 'reviewedBy:id,name']);

        return Inertia::render('Admin/Bookings/Show', [
            'booking' => [
                'id' => $booking->id,
                'booking_reference' => $booking->booking_reference,
                'status' => $booking->status,
                'status_label' => Booking::STATUSES[$booking->status] ?? $booking->status,
                'is_hold_expired' => $booking->isHoldExpired(),
                'hold_expires_at' => $booking->hold_expires_at?->format('Y-m-d H:i:s'),
                'confirmed_at' => $booking->confirmed_at?->format('Y-m-d H:i:s'),
                'declined_at' => $booking->declined_at?->format('Y-m-d H:i:s'),
                'cancelled_at' => $booking->cancelled_at?->format('Y-m-d H:i:s'),
                'slot_date' => $booking->slot_date->toDateString(),
                'slot_name' => $booking->slot_name,
                'start_at' => $booking->start_at->format('Y-m-d g:i A'),
                'end_at' => $booking->end_at->format('Y-m-d g:i A'),
                'customer_name' => $booking->customer_name,
                'customer_phone_raw' => $booking->customer_phone_raw,
                'customer_phone_normalized' => $booking->customer_phone_normalized,
                'customer_email' => $booking->customer_email,
                'event_type' => $booking->event_type,
                'guest_count' => $booking->guest_count,
                'customer_notes' => $booking->customer_notes,
                'internal_notes' => $booking->internal_notes,
                'decoration_mode' => $booking->decoration_mode,
                'decoration_snapshot' => $booking->decoration_snapshot,
                'catering_mode' => $booking->catering_mode,
                'catering_snapshot' => $booking->catering_snapshot,
                'venue_fee_formatted' => Money::formatBdt($booking->venue_fee_poisha),
                'venue_fee_source' => $booking->venue_fee_source,
                'decoration_fee_formatted' => Money::formatBdt($booking->decoration_fee_poisha),
                'catering_fee_formatted' => Money::formatBdt($booking->catering_fee_poisha),
                'extras_fee_formatted' => Money::formatBdt($booking->extras_fee_poisha),
                'admin_fee_formatted' => Money::formatBdt($booking->admin_fee_poisha),
                'discount_formatted' => Money::formatBdt($booking->discount_poisha),
                'grand_total_poisha' => $booking->grand_total_poisha,
                'grand_total_formatted' => Money::formatBdt($booking->grand_total_poisha),
                'payment_status' => $booking->payment_status,
                'payment_status_label' => Booking::PAYMENT_STATUSES[$booking->payment_status] ?? $booking->payment_status,
                'amount_paid_poisha' => $booking->amount_paid_poisha,
                'amount_paid_formatted' => Money::formatBdt($booking->amount_paid_poisha),
                'balance_due_formatted' => Money::formatBdt(max(0, $booking->grand_total_poisha - $booking->amount_paid_poisha)),
                'items' => $booking->items->map(fn ($i) => [
                    'id' => $i->id,
                    'item_type' => $i->item_type,
                    'title' => $i->title,
                    'quantity' => $i->quantity,
                    'unit_price_formatted' => Money::formatBdt($i->unit_price_poisha),
                    'total_price_formatted' => Money::formatBdt($i->total_price_poisha),
                ]),
                'payments' => $booking->payments->map(fn (BookingPayment $p) => [
                    'id' => $p->id,
                    'payment_type' => $p->payment_type,
                    'amount_formatted' => Money::formatBdt($p->amount_poisha),
                    'payment_method_label' => BookingPayment::METHODS[$p->payment_method] ?? $p->payment_method,
                    'reference' => $p->reference,
                    'notes' => $p->notes,
                    'paid_at' => $p->paid_at->format('Y-m-d H:i'),
                    'recorded_by' => $p->recordedBy?->name,
                ]),
            ],
            'paymentMethods' => BookingPayment::METHODS,
        ]);
    }

    public function storeManual(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'venue_slot_id' => ['required', 'integer', 'exists:venue_slots,id'],
            'customer_name' => ['required', 'string', 'max:180'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'event_type' => ['required', 'string', 'max:100'],
            'guest_count' => ['required', 'integer', 'min:1', 'max:10000'],
            'decoration_mode' => ['required', Rule::in(['own', 'package'])],
            'decoration_package_id' => ['nullable', 'integer', 'exists:decoration_packages,id'],
            'catering_mode' => ['required', Rule::in(['own', 'preset', 'custom'])],
            'catering_menu_id' => ['nullable', 'integer', 'exists:catering_menus,id'],
            'catering_addon_item_ids' => ['nullable', 'array'],
            'catering_addon_item_ids.*' => ['integer'],
            'catering_custom_item_ids' => ['nullable', 'array'],
            'catering_custom_item_ids.*' => ['integer'],
            'extra_ids' => ['nullable', 'array'],
            'extra_ids.*' => ['integer'],
            'initial_status' => ['required', Rule::in([Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED])],
            'customer_notes' => ['nullable', 'string', 'max:2000'],
            'internal_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        try {
            $booking = $this->bookingService->createBooking([
                ...$validated,
                'is_manual' => true,
            ], $request->user());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['customer_phone' => $e->getMessage()]);
        } catch (SlotUnavailableException|InvalidQuoteException $e) {
            return back()->with('error', $e->getMessage());
        }

        return redirect()->route('admin.bookings.show', $booking->id)->with('success', "Manual booking {$booking->booking_reference} created.");
    }

    public function confirm(Request $request, Booking $booking): RedirectResponse
    {
        try {
            $this->bookingService->confirmBooking(
                $booking,
                $request->user(),
                (bool) $request->boolean('recheck_availability')
            );
        } catch (SlotUnavailableException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', "Booking {$booking->booking_reference} confirmed.");
    }

    public function decline(Request $request, Booking $booking): RedirectResponse
    {
        try {
            $this->bookingService->declineBooking($booking, $request->user(), $request->input('internal_notes'));
        } catch (SlotUnavailableException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', "Booking {$booking->booking_reference} declined and slot released.");
    }

    public function cancel(Request $request, Booking $booking): RedirectResponse
    {
        $this->bookingService->cancelBooking($booking, $request->user(), $request->input('internal_notes'));

        return back()->with('success', "Booking {$booking->booking_reference} cancelled and slot released.");
    }

    public function updateNotes(Request $request, Booking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'internal_notes' => ['nullable', 'string', 'max:3000'],
        ]);

        $booking->update(['internal_notes' => $validated['internal_notes'] ?? null]);

        return back()->with('success', 'Internal notes updated.');
    }

    public function storePayment(Request $request, Booking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'payment_type' => ['required', Rule::in([BookingPayment::TYPE_PAYMENT, BookingPayment::TYPE_REFUND])],
            'amount_bdt' => ['required', 'numeric', 'gt:0'],
            'payment_method' => ['required', Rule::in(array_keys(BookingPayment::METHODS))],
            'reference' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
            'paid_at' => ['required', 'date'],
        ]);

        $this->bookingService->recordPayment($booking, $request->user(), [
            'payment_type' => $validated['payment_type'],
            'amount_poisha' => Money::bdtToPoisha($validated['amount_bdt']),
            'payment_method' => $validated['payment_method'],
            'reference' => $validated['reference'] ?? null,
            'notes' => $validated['notes'] ?? null,
            'paid_at' => $validated['paid_at'],
        ]);

        return back()->with('success', 'Payment record saved and payment status updated.');
    }
}
