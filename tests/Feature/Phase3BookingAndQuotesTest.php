<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\CateringCategory;
use App\Models\CateringItem;
use App\Models\CateringMenu;
use App\Models\DecorationPackage;
use App\Models\PricingRule;
use App\Models\SlotTemplate;
use App\Models\User;
use App\Models\VenueSlot;
use App\Services\AvailabilityService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Phase3BookingAndQuotesTest extends TestCase
{
    use RefreshDatabase;

    public function test_quote_calculation_no_double_charge_and_historical_price_immutability(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        $template = SlotTemplate::create([
            'name' => 'Evening Gala',
            'start_time' => '18:00:00',
            'end_time' => '23:30:00',
            'crosses_midnight' => false,
            'base_fee_poisha' => 8000000, // 80,000 BDT
        ]);

        $slot = VenueSlot::create([
            'slot_template_id' => $template->id,
            'slot_date' => '2026-12-25',
            'name' => 'Evening Gala',
            'start_at' => '2026-12-25 18:00:00',
            'end_at' => '2026-12-25 23:30:00',
            'base_fee_poisha' => 8000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        $deco = DecorationPackage::create([
            'name' => 'Royal Floral',
            'slug' => 'royal-floral',
            'price_poisha' => 3500000, // 35,000 BDT
            'included_services' => ['Floral stage', 'Entrance arch'],
            'is_published' => true,
            'is_active' => true,
        ]);

        $cat = CateringCategory::create(['name' => 'Mains', 'slug' => 'mains']);
        $biryani = CateringItem::create([
            'catering_category_id' => $cat->id,
            'name' => 'Kacchi Biryani',
            'price_per_person_poisha' => 65000, // 650 BDT
            'allow_custom_selection' => true,
        ]);
        $kebab = CateringItem::create([
            'catering_category_id' => $cat->id,
            'name' => 'Jali Kebab',
            'price_per_person_poisha' => 15000, // 150 BDT
            'allow_custom_selection' => true,
        ]);

        $menu = CateringMenu::create([
            'name' => 'Heritage Feast',
            'slug' => 'heritage-feast',
            'base_price_per_person_poisha' => 100000, // 1,000 BDT
            'is_published' => true,
            'is_active' => true,
        ]);

        $menu->guestTiers()->create([
            'tierable_type' => 'menu',
            'min_guests' => 100,
            'max_guests' => 300,
            'price_per_person_poisha' => 90000, // 900 BDT for 100-300 guests
        ]);

        $menu->menuItems()->create(['catering_item_id' => $biryani->id, 'inclusion_type' => 'included']);
        $menu->menuItems()->create([
            'catering_item_id' => $kebab->id,
            'inclusion_type' => 'addon',
            'addon_price_per_person_poisha' => 12000, // 120 BDT addon
        ]);

        // Request quote for 200 guests; deliberately pass included item ($biryani->id) in addons to verify no double charge!
        $quoteResp = $this->postJson(route('public.quote'), [
            'venue_slot_id' => $slot->id,
            'guest_count' => 200,
            'decoration_mode' => 'package',
            'decoration_package_id' => $deco->id,
            'catering_mode' => 'preset',
            'catering_menu_id' => $menu->id,
            'catering_addon_item_ids' => [$biryani->id, $kebab->id],
        ])->assertOk()->json('quote');

        // Expected: Venue 80,000 + Deco 35,000 + Menu (200 * 900 = 180,000) + Addon (200 * 120 = 24,000) = 319,000 BDT (31,900,000 poisha)
        $this->assertSame(8000000, $quoteResp['venue_fee_poisha']);
        $this->assertSame(3500000, $quoteResp['decoration_fee_poisha']);
        $this->assertSame(20400000, $quoteResp['catering_fee_poisha']);
        $this->assertSame(31900000, $quoteResp['grand_total_poisha']);

        // Submit booking
        $bookResp = $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot->id,
            'guest_count' => 200,
            'event_type' => 'Wedding',
            'decoration_mode' => 'package',
            'decoration_package_id' => $deco->id,
            'catering_mode' => 'preset',
            'catering_menu_id' => $menu->id,
            'catering_addon_item_ids' => [$biryani->id, $kebab->id],
            'customer_name' => 'Amina Rahman',
            'customer_phone' => '01712-345678',
            'idempotency_key' => 'idem-key-1',
            'expected_quote_hash' => $quoteResp['quote_hash'],
        ])->assertCreated()->json('booking');

        $booking = Booking::where('booking_reference', $bookResp['booking_reference'])->firstOrFail();
        $this->assertSame(31900000, $booking->grand_total_poisha);
        $this->assertSame('8801712345678', $booking->customer_phone_normalized);

        // Idempotent repeat submission returns same booking without error or duplicate
        $repeatResp = $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot->id,
            'guest_count' => 200,
            'event_type' => 'Wedding',
            'decoration_mode' => 'package',
            'decoration_package_id' => $deco->id,
            'catering_mode' => 'preset',
            'catering_menu_id' => $menu->id,
            'catering_addon_item_ids' => [$biryani->id, $kebab->id],
            'customer_name' => 'Amina Rahman',
            'customer_phone' => '01712-345678',
            'idempotency_key' => 'idem-key-1',
            'expected_quote_hash' => $quoteResp['quote_hash'],
        ])->assertCreated()->json('booking');

        $this->assertSame($bookResp['booking_reference'], $repeatResp['booking_reference']);
        $this->assertDatabaseCount('bookings', 1);

        // Admin edits slot price and decoration package price -> existing booking MUST retain original prices!
        $this->actingAs($manager)->put(route('admin.slots.update', $slot->id), [
            'name' => 'Evening Gala',
            'start_time' => '18:00',
            'end_time' => '23:30',
            'base_fee_bdt' => '120000',
        ]);
        $deco->update(['price_poisha' => 5000000]);

        $booking->refresh();
        $this->assertSame(8000000, $booking->venue_fee_poisha);
        $this->assertSame(3500000, $booking->decoration_fee_poisha);
        $this->assertSame(31900000, $booking->grand_total_poisha);

        // Public calendar never leaks customer info
        $publicData = $this->getJson(route('public.availability.data', ['month' => '2026-12']))
            ->assertOk()
            ->json('slots');
        $this->assertSame('pending', $publicData[0]['public_status']);
        $this->assertArrayNotHasKey('active_booking', $publicData[0]);
        $this->assertArrayNotHasKey('customer_name', $publicData[0]);
    }

    public function test_overlapping_double_booking_and_price_change_detection(): void
    {
        $slot1 = VenueSlot::create([
            'slot_date' => '2026-12-26',
            'name' => 'Night Reception',
            'start_at' => '2026-12-26 19:00:00',
            'end_at' => '2026-12-27 01:00:00',
            'base_fee_poisha' => 9000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        $slot2 = VenueSlot::create([
            'slot_date' => '2026-12-27',
            'name' => 'Midnight Overlap',
            'start_at' => '2026-12-27 00:30:00',
            'end_at' => '2026-12-27 04:00:00',
            'base_fee_poisha' => 4000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        // Quote slot1, then insert a price override before submit -> expect 409 price_changed
        $quote1 = $this->postJson(route('public.quote'), [
            'venue_slot_id' => $slot1->id,
            'guest_count' => 100,
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
        ])->assertOk()->json('quote');

        PricingRule::create([
            'name' => 'Special Surge',
            'scope_type' => PricingRule::SCOPE_EXACT_DATE,
            'exact_date' => '2026-12-26',
            'price_poisha' => 11000000,
            'is_active' => true,
        ]);

        $priceChangeResp = $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot1->id,
            'guest_count' => 100,
            'event_type' => 'Reception',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Tariq Hasan',
            'customer_phone' => '01811223344',
            'expected_quote_hash' => $quote1['quote_hash'],
        ])->assertStatus(409)->json();

        $this->assertSame('price_changed', $priceChangeResp['code']);
        $this->assertSame(11000000, $priceChangeResp['updated_quote']['grand_total_poisha']);

        // Now accept updated hash
        $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot1->id,
            'guest_count' => 100,
            'event_type' => 'Reception',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Tariq Hasan',
            'customer_phone' => '01811223344',
            'expected_quote_hash' => $priceChangeResp['updated_quote']['quote_hash'],
        ])->assertCreated();

        // Second attempt on same slot1 -> 409 slot_unavailable
        $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot1->id,
            'guest_count' => 100,
            'event_type' => 'Dinner',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Second Guest',
            'customer_phone' => '01911223344',
        ])->assertStatus(409)->assertJsonPath('code', 'slot_unavailable');

        // Attempt on overlapping slot2 (00:30-04:00 overlaps 19:00-01:00) -> 409 slot_unavailable
        $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot2->id,
            'guest_count' => 80,
            'event_type' => 'Afterparty',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Overlap Guest',
            'customer_phone' => '01611223344',
        ])->assertStatus(409)->assertJsonPath('code', 'slot_unavailable');
    }

    public function test_expired_hold_releases_slot_and_requires_recheck_before_confirm_and_payment_ledger(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        $slot = VenueSlot::create([
            'slot_date' => '2026-12-28',
            'name' => 'Day Event',
            'start_at' => '2026-12-28 10:00:00',
            'end_at' => '2026-12-28 15:00:00',
            'base_fee_poisha' => 5000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        $resp = $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot->id,
            'guest_count' => 120,
            'event_type' => 'Akika',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Nusrat Jahan',
            'customer_phone' => '+8801711000011',
        ])->assertCreated()->json('booking');

        $booking = Booking::where('booking_reference', $resp['booking_reference'])->firstOrFail();

        // Force hold expiry into the past
        $booking->update(['hold_expires_at' => CarbonImmutable::now('Asia/Dhaka')->subMinutes(5)]);

        // Standard confirm without recheck must fail
        $this->actingAs($manager)
            ->post(route('admin.bookings.confirm', $booking->id))
            ->assertSessionHas('error');

        $booking->refresh();
        $this->assertSame(Booking::STATUS_EXPIRED, $booking->status);

        // Public calendar shows slot available again after hold expires
        $availability = app(AvailabilityService::class);
        $publicSlots = $availability->getCalendarSlots('2026-12-28', '2026-12-28', null, null, true);
        $this->assertSame('available', $publicSlots->first()['public_status']);

        // Admin confirms with recheck_availability = true while slot is still free
        $this->actingAs($manager)
            ->post(route('admin.bookings.confirm', $booking->id), ['recheck_availability' => true])
            ->assertSessionHas('success');

        $booking->refresh();
        $this->assertSame(Booking::STATUS_CONFIRMED, $booking->status);

        // Confirmed booking keeps slot booked
        $publicSlots = $availability->getCalendarSlots('2026-12-28', '2026-12-28', null, null, true);
        $this->assertSame('booked', $publicSlots->first()['public_status']);

        // Record partial then full manual payment
        $this->actingAs($manager)
            ->post(route('admin.bookings.payments.store', $booking->id), [
                'payment_type' => 'payment',
                'amount_bdt' => '20000',
                'payment_method' => 'bkash_manual',
                'reference' => 'TRX123',
                'paid_at' => '2026-12-05 14:00',
            ])
            ->assertSessionHasNoErrors();

        $booking->refresh();
        $this->assertSame(Booking::PAYMENT_PARTIAL, $booking->payment_status);
        $this->assertSame(2000000, $booking->amount_paid_poisha);

        $this->actingAs($manager)
            ->post(route('admin.bookings.payments.store', $booking->id), [
                'payment_type' => 'payment',
                'amount_bdt' => '30000',
                'payment_method' => 'cash',
                'paid_at' => '2026-12-05 15:00',
            ])
            ->assertSessionHasNoErrors();

        $booking->refresh();
        $this->assertSame(Booking::PAYMENT_PAID, $booking->payment_status);
        $this->assertSame(5000000, $booking->amount_paid_poisha);
    }

    public function test_guest_tier_validation_rejects_overlapping_tiers(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        $this->actingAs($manager)
            ->post(route('admin.catering.menus.store'), [
                'name' => 'Bad Tiers Menu',
                'base_price_per_person_bdt' => '800',
                'tiers' => [
                    ['min_guests' => 100, 'max_guests' => 250, 'price_per_person_bdt' => '850'],
                    ['min_guests' => 200, 'max_guests' => 400, 'price_per_person_bdt' => '750'],
                ],
            ])
            ->assertSessionHasErrors('tiers');
    }
}
