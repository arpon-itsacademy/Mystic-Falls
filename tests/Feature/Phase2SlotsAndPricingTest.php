<?php

namespace Tests\Feature;

use App\Models\BlockedDate;
use App\Models\PricingRule;
use App\Models\SlotTemplate;
use App\Models\User;
use App\Models\VenueSlot;
use App\Services\AvailabilityService;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Phase2SlotsAndPricingTest extends TestCase
{
    use RefreshDatabase;

    public function test_slot_templates_and_bulk_preview_apply_with_after_midnight_support(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        // Create evening template crossing midnight (19:00 -> 01:00)
        $this->actingAs($manager)
            ->post(route('admin.slots.templates.store'), [
                'name' => 'Grand Night Reception',
                'start_time' => '19:00',
                'end_time' => '01:00',
                'base_fee_bdt' => '95000',
                'is_active' => true,
            ])
            ->assertRedirect();

        $template = SlotTemplate::firstOrFail();
        $this->assertTrue($template->crosses_midnight);
        $this->assertSame(9500000, $template->base_fee_poisha);

        // Preview Fridays (ISO 5) and Saturdays (ISO 6) in 2026-12-10 .. 2026-12-14
        // 2026-12-11 (Fri), 2026-12-12 (Sat)
        $previewResp = $this->actingAs($manager)
            ->postJson(route('admin.slots.bulk.preview'), [
                'slot_template_id' => $template->id,
                'mode' => 'weekdays',
                'start_date' => '2026-12-10',
                'end_date' => '2026-12-14',
                'weekdays' => [5, 6],
            ])
            ->assertOk()
            ->json();

        $this->assertSame(2, $previewResp['create_count']);
        $this->assertTrue($previewResp['preview'][0]['crosses_midnight']);

        // Apply bulk generation
        $this->actingAs($manager)
            ->post(route('admin.slots.bulk.apply'), [
                'slot_template_id' => $template->id,
                'mode' => 'weekdays',
                'start_date' => '2026-12-10',
                'end_date' => '2026-12-14',
                'weekdays' => [5, 6],
            ])
            ->assertRedirect();

        $this->assertDatabaseCount('venue_slots', 2);

        $fridaySlot = VenueSlot::whereDate('slot_date', '2026-12-11')->firstOrFail();
        $this->assertSame('2026-12-11 19:00:00', $fridaySlot->start_at->format('Y-m-d H:i:s'));
        $this->assertSame('2026-12-12 01:00:00', $fridaySlot->end_at->format('Y-m-d H:i:s'));

        // Custom slot on 2026-12-12 at 00:30-03:00 overlaps Friday's post-midnight slot!
        $this->actingAs($manager)
            ->post(route('admin.slots.custom.store'), [
                'slot_date' => '2026-12-12',
                'name' => 'Early Morning Overlap',
                'start_time' => '00:30',
                'end_time' => '03:00',
                'base_fee_bdt' => '20000',
            ])
            ->assertSessionHasErrors('start_time');
    }

    public function test_pricing_override_precedence_and_unambiguous_validation(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        $templateA = SlotTemplate::create([
            'name' => 'Day Slot',
            'start_time' => '10:00:00',
            'end_time' => '15:00:00',
            'crosses_midnight' => false,
            'base_fee_poisha' => 6000000,
        ]);

        $templateB = SlotTemplate::create([
            'name' => 'Evening Slot',
            'start_time' => '18:00:00',
            'end_time' => '23:00:00',
            'crosses_midnight' => false,
            'base_fee_poisha' => 8000000,
        ]);

        $slotA = VenueSlot::create([
            'slot_template_id' => $templateA->id,
            'slot_date' => '2026-12-16',
            'name' => 'Day Slot',
            'start_at' => '2026-12-16 10:00:00',
            'end_at' => '2026-12-16 15:00:00',
            'base_fee_poisha' => 6000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        $pricing = app(PricingService::class);

        // 1. Base fee initially
        $this->assertSame(6000000, $pricing->resolveSlotPrice($slotA)['price_poisha']);

        // 2. Add Month override (all slots) -> 70,000
        PricingRule::create([
            'name' => 'Dec All',
            'scope_type' => PricingRule::SCOPE_MONTH,
            'slot_template_id' => null,
            'year' => 2026,
            'month' => 12,
            'price_poisha' => 7000000,
            'is_active' => true,
        ]);
        $this->assertSame(7000000, $pricing->resolveSlotPrice($slotA)['price_poisha']);

        // 3. Add Month override (slot-specific) -> 72,000 beats all-slots month
        PricingRule::create([
            'name' => 'Dec Day Specific',
            'scope_type' => PricingRule::SCOPE_MONTH,
            'slot_template_id' => $templateA->id,
            'year' => 2026,
            'month' => 12,
            'price_poisha' => 7200000,
            'is_active' => true,
        ]);
        $this->assertSame(7200000, $pricing->resolveSlotPrice($slotA)['price_poisha']);

        // 4. Add Date Range override (all slots) -> 85,000 beats Month slot-specific
        PricingRule::create([
            'name' => 'Mid Dec Peak All',
            'scope_type' => PricingRule::SCOPE_DATE_RANGE,
            'slot_template_id' => null,
            'start_date' => '2026-12-15',
            'end_date' => '2026-12-20',
            'price_poisha' => 8500000,
            'is_active' => true,
        ]);
        $this->assertSame(8500000, $pricing->resolveSlotPrice($slotA)['price_poisha']);

        // 5. Add Exact Date override (all slots) -> 90,000 beats Date Range
        PricingRule::create([
            'name' => 'Victory Day All',
            'scope_type' => PricingRule::SCOPE_EXACT_DATE,
            'slot_template_id' => null,
            'exact_date' => '2026-12-16',
            'price_poisha' => 9000000,
            'is_active' => true,
        ]);
        $this->assertSame(9000000, $pricing->resolveSlotPrice($slotA)['price_poisha']);

        // 6. Add Exact Date override (slot-specific) -> 99,000 wins
        PricingRule::create([
            'name' => 'Victory Day Day-Slot',
            'scope_type' => PricingRule::SCOPE_EXACT_DATE,
            'slot_template_id' => $templateA->id,
            'exact_date' => '2026-12-16',
            'price_poisha' => 9900000,
            'is_active' => true,
        ]);
        $resolved = $pricing->resolveSlotPrice($slotA);
        $this->assertSame(9900000, $resolved['price_poisha']);
        $this->assertSame('exact_date_slot', $resolved['source_code']);

        // 7. Reject overlapping equally-specific date range rule (all slots)
        $this->actingAs($manager)
            ->post(route('admin.pricing.store'), [
                'name' => 'Conflicting Range',
                'scope_type' => PricingRule::SCOPE_DATE_RANGE,
                'slot_template_id' => '',
                'start_date' => '2026-12-18',
                'end_date' => '2026-12-25',
                'price_bdt' => '88000',
                'is_active' => true,
            ])
            ->assertSessionHasErrors('scope_type');

        // Different slot template on same range is allowed
        $this->actingAs($manager)
            ->post(route('admin.pricing.store'), [
                'name' => 'Evening Range',
                'scope_type' => PricingRule::SCOPE_DATE_RANGE,
                'slot_template_id' => $templateB->id,
                'start_date' => '2026-12-18',
                'end_date' => '2026-12-25',
                'price_bdt' => '92000',
                'is_active' => true,
            ])
            ->assertSessionHasNoErrors();
    }

    public function test_block_offline_and_release_slot_workflows(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        $slot = VenueSlot::create([
            'slot_date' => '2026-12-22',
            'name' => 'Morning Event',
            'start_at' => '2026-12-22 09:00:00',
            'end_at' => '2026-12-22 14:00:00',
            'base_fee_poisha' => 5000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        // Mark booked offline
        $this->actingAs($manager)
            ->patch(route('admin.slots.status', $slot->id), [
                'status' => VenueSlot::STATUS_BOOKED_OFFLINE,
            ])
            ->assertRedirect();

        $availability = app(AvailabilityService::class);
        $publicRow = $availability->getCalendarSlots('2026-12-22', '2026-12-22', null, null, true)->first();
        $this->assertSame('booked', $publicRow['public_status']);

        // Release slot
        $this->actingAs($manager)
            ->patch(route('admin.slots.status', $slot->id), [
                'status' => VenueSlot::STATUS_AVAILABLE,
            ])
            ->assertRedirect();

        $publicRow = $availability->getCalendarSlots('2026-12-22', '2026-12-22', null, null, true)->first();
        $this->assertSame('available', $publicRow['public_status']);

        // Block full date
        $this->actingAs($manager)
            ->post(route('admin.slots.block-date'), [
                'block_date' => '2026-12-22',
                'reason' => 'Annual Maintenance',
            ])
            ->assertRedirect();

        $publicRow = $availability->getCalendarSlots('2026-12-22', '2026-12-22', null, null, true)->first();
        $this->assertSame('unavailable', $publicRow['public_status']);

        $blockedDate = BlockedDate::firstOrFail();
        $this->actingAs($manager)
            ->delete(route('admin.slots.unblock-date', $blockedDate->id))
            ->assertRedirect();

        $publicRow = $availability->getCalendarSlots('2026-12-22', '2026-12-22', null, null, true)->first();
        $this->assertSame('available', $publicRow['public_status']);
    }
}
