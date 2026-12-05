<?php

namespace App\Http\Controllers\Public;

use App\Exceptions\InvalidQuoteException;
use App\Exceptions\PriceChangedException;
use App\Exceptions\SlotUnavailableException;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\BookingExtra;
use App\Models\CateringCategory;
use App\Models\CateringItem;
use App\Models\CateringMenu;
use App\Models\DecorationPackage;
use App\Models\Venue;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use App\Services\QuoteService;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class BookingController extends Controller
{
    public function __construct(
        private readonly AvailabilityService $availabilityService,
        private readonly QuoteService $quoteService,
        private readonly BookingService $bookingService
    ) {
    }

    public function index(Request $request): Response
    {
        $now = CarbonImmutable::now('Asia/Dhaka');
        $month = (string) $request->string('month', $now->format('Y-m'));
        if (! preg_match('/^\d{4}-\d{2}$/', $month)) {
            $month = $now->format('Y-m');
        }

        $monthStart = CarbonImmutable::createFromFormat('Y-m', $month, 'Asia/Dhaka')->startOfMonth();
        $monthEnd = $monthStart->endOfMonth();

        $slots = $this->availabilityService->getCalendarSlots(
            $monthStart->toDateString(),
            $monthEnd->toDateString(),
            null,
            null,
            true // publicOnly: strips customer names, phone numbers, event details, internal notes
        );

        $decorationPackages = DecorationPackage::query()
            ->where('is_active', true)
            ->where('is_published', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (DecorationPackage $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'description' => $p->description,
                'included_services' => $p->included_services ?? [],
                'price_poisha' => $p->price_poisha,
                'price_formatted' => Money::formatBdt($p->price_poisha),
            ]);

        $cateringMenus = CateringMenu::query()
            ->with(['guestTiers', 'menuItems.item:id,name,price_per_person_poisha,is_active'])
            ->where('is_active', true)
            ->where('is_published', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (CateringMenu $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'description' => $m->description,
                'base_price_per_person_poisha' => $m->base_price_per_person_poisha,
                'base_price_formatted' => Money::formatBdt($m->base_price_per_person_poisha),
                'tiers' => $m->guestTiers->map(fn ($t) => [
                    'min_guests' => $t->min_guests,
                    'max_guests' => $t->max_guests,
                    'price_per_person_poisha' => $t->price_per_person_poisha,
                    'price_formatted' => Money::formatBdt($t->price_per_person_poisha),
                ])->values(),
                'included_items' => $m->menuItems
                    ->where('inclusion_type', 'included')
                    ->map(fn ($mi) => ['id' => $mi->catering_item_id, 'name' => $mi->item?->name])
                    ->values(),
                'addon_items' => $m->menuItems
                    ->where('inclusion_type', 'addon')
                    ->filter(fn ($mi) => $mi->item && $mi->item->is_active)
                    ->map(fn ($mi) => [
                        'id' => $mi->catering_item_id,
                        'name' => $mi->item->name,
                        'price_per_person_poisha' => $mi->addon_price_per_person_poisha ?? $mi->item->price_per_person_poisha,
                        'price_formatted' => Money::formatBdt($mi->addon_price_per_person_poisha ?? $mi->item->price_per_person_poisha),
                    ])
                    ->values(),
            ]);

        $cateringCategories = CateringCategory::query()
            ->where('is_active', true)
            ->with(['items' => function ($q) {
                $q->where('is_active', true)
                    ->where('allow_custom_selection', true)
                    ->with('guestTiers')
                    ->orderBy('sort_order');
            }])
            ->orderBy('sort_order')
            ->get()
            ->map(fn (CateringCategory $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'items' => $c->items->map(fn (CateringItem $item) => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'description' => $item->description,
                    'price_per_person_poisha' => $item->price_per_person_poisha,
                    'price_formatted' => Money::formatBdt($item->price_per_person_poisha),
                    'tiers' => $item->guestTiers->map(fn ($t) => [
                        'min_guests' => $t->min_guests,
                        'max_guests' => $t->max_guests,
                        'price_per_person_poisha' => $t->price_per_person_poisha,
                    ])->values(),
                ])->values(),
            ]);

        $optionalExtras = BookingExtra::query()
            ->where('is_active', true)
            ->where('is_optional', true)
            ->where('is_discount', false)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (BookingExtra $e) => [
                'id' => $e->id,
                'name' => $e->name,
                'description' => $e->description,
                'pricing_type' => $e->pricing_type,
                'amount_poisha' => $e->amount_poisha,
                'amount_formatted' => Money::formatBdt($e->amount_poisha),
                'percentage_bps' => $e->percentage_bps,
            ]);

        return Inertia::render('Public/Booking', [
            'venue' => Venue::current(),
            'month' => $month,
            'slots' => $slots,
            'decorationPackages' => $decorationPackages,
            'cateringMenus' => $cateringMenus,
            'cateringCategories' => $cateringCategories,
            'optionalExtras' => $optionalExtras,
            'initialSlotId' => $request->filled('slot') ? (int) $request->input('slot') : null,
        ]);
    }

    public function calendarData(Request $request): JsonResponse
    {
        $month = (string) $request->string('month', CarbonImmutable::now('Asia/Dhaka')->format('Y-m'));
        if (! preg_match('/^\d{4}-\d{2}$/', $month)) {
            $month = CarbonImmutable::now('Asia/Dhaka')->format('Y-m');
        }

        $monthStart = CarbonImmutable::createFromFormat('Y-m', $month, 'Asia/Dhaka')->startOfMonth();
        $monthEnd = $monthStart->endOfMonth();

        $slots = $this->availabilityService->getCalendarSlots(
            $monthStart->toDateString(),
            $monthEnd->toDateString(),
            null,
            null,
            true
        );

        return response()->json([
            'month' => $month,
            'slots' => $slots,
        ]);
    }

    public function quote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'venue_slot_id' => ['required', 'integer', 'exists:venue_slots,id'],
            'guest_count' => ['required', 'integer', 'min:1', 'max:10000'],
            'decoration_mode' => ['required', Rule::in(['own', 'package'])],
            'decoration_package_id' => ['nullable', 'integer'],
            'catering_mode' => ['required', Rule::in(['own', 'preset', 'custom'])],
            'catering_menu_id' => ['nullable', 'integer'],
            'catering_addon_item_ids' => ['nullable', 'array'],
            'catering_addon_item_ids.*' => ['integer'],
            'catering_custom_item_ids' => ['nullable', 'array'],
            'catering_custom_item_ids.*' => ['integer'],
            'extra_ids' => ['nullable', 'array'],
            'extra_ids.*' => ['integer'],
        ]);

        try {
            $quote = $this->quoteService->calculate($validated);

            return response()->json(['quote' => $quote]);
        } catch (InvalidQuoteException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'venue_slot_id' => ['required', 'integer', 'exists:venue_slots,id'],
            'guest_count' => ['required', 'integer', 'min:1', 'max:10000'],
            'event_type' => ['required', 'string', 'max:100'],
            'decoration_mode' => ['required', Rule::in(['own', 'package'])],
            'decoration_package_id' => ['nullable', 'integer'],
            'catering_mode' => ['required', Rule::in(['own', 'preset', 'custom'])],
            'catering_menu_id' => ['nullable', 'integer'],
            'catering_addon_item_ids' => ['nullable', 'array'],
            'catering_addon_item_ids.*' => ['integer'],
            'catering_custom_item_ids' => ['nullable', 'array'],
            'catering_custom_item_ids.*' => ['integer'],
            'extra_ids' => ['nullable', 'array'],
            'extra_ids.*' => ['integer'],
            'customer_name' => ['required', 'string', 'max:180'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'customer_notes' => ['nullable', 'string', 'max:2000'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'expected_quote_hash' => ['nullable', 'string', 'max:64'],
        ]);

        try {
            $booking = $this->bookingService->createBooking($validated);

            return response()->json([
                'booking' => [
                    'booking_reference' => $booking->booking_reference,
                    'status' => $booking->status,
                    'slot_date' => $booking->slot_date->toDateString(),
                    'slot_name' => $booking->slot_name,
                    'grand_total_poisha' => $booking->grand_total_poisha,
                    'grand_total_formatted' => Money::formatBdt($booking->grand_total_poisha),
                    'hold_expires_at' => $booking->hold_expires_at?->format('Y-m-d g:i A'),
                    'redirect_url' => route('public.booking.confirmation', $booking->booking_reference),
                ],
            ], 201);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'code' => 'validation_error',
                'message' => $e->getMessage(),
                'errors' => ['customer_phone' => [$e->getMessage()]],
            ], 422);
        } catch (PriceChangedException $e) {
            return response()->json([
                'code' => 'price_changed',
                'message' => $e->getMessage(),
                'updated_quote' => $e->updatedQuote,
            ], 409);
        } catch (SlotUnavailableException $e) {
            return response()->json([
                'code' => 'slot_unavailable',
                'message' => $e->getMessage(),
                'refreshed_slots' => $e->refreshedSlots,
            ], 409);
        } catch (InvalidQuoteException $e) {
            return response()->json([
                'code' => 'invalid_quote',
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function confirmation(string $reference): Response
    {
        $booking = Booking::query()
            ->with('items')
            ->where('booking_reference', $reference)
            ->firstOrFail();

        return Inertia::render('Public/BookingConfirmation', [
            'venue' => Venue::current(),
            'booking' => [
                'booking_reference' => $booking->booking_reference,
                'status' => $booking->status,
                'status_label' => Booking::STATUSES[$booking->status] ?? $booking->status,
                'hold_expires_at' => $booking->hold_expires_at?->format('M j, Y g:i A'),
                'slot_date' => $booking->slot_date->toDateString(),
                'slot_name' => $booking->slot_name,
                'start_time_label' => $booking->start_at->format('g:i A'),
                'end_time_label' => $booking->end_at->format('g:i A'),
                'customer_name' => $booking->customer_name,
                'customer_phone' => $booking->customer_phone_normalized,
                'customer_email' => $booking->customer_email,
                'event_type' => $booking->event_type,
                'guest_count' => $booking->guest_count,
                'grand_total_formatted' => Money::formatBdt($booking->grand_total_poisha),
                'items' => $booking->items->map(fn ($i) => [
                    'title' => $i->title,
                    'quantity' => $i->quantity,
                    'unit_price_formatted' => Money::formatBdt($i->unit_price_poisha),
                    'total_price_formatted' => Money::formatBdt($i->total_price_poisha),
                ]),
            ],
        ]);
    }
}
