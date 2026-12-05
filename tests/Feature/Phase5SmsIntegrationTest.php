<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use App\Models\User;
use App\Models\VenueSlot;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase5SmsIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_and_admin_sms_switches_work_independently_in_test_mode_and_secrets_stay_masked(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR, 'is_active' => true]);

        // Configure SMS in local test mode: customer ON, admin OFF, confirm ON
        $this->actingAs($admin)
            ->put(route('admin.sms.update'), [
                'test_mode' => true,
                'master_enabled' => true,
                'customer_on_submit_enabled' => true,
                'admin_on_submit_enabled' => false,
                'customer_on_confirm_enabled' => true,
                'api_key' => 'super-secret-bulksms-key-9876',
                'sender_id' => 'MysticFalls',
                'api_base_url' => 'https://bulksmsbd.net/api/smsapi',
                'admin_numbers' => ['01711112222'],
                'templates' => SmsSetting::defaultTemplates(),
            ])
            ->assertSessionHasNoErrors();

        $settings = SmsSetting::current();
        $this->assertSame('super-secret-bulksms-key-9876', $settings->getDecryptedApiKey());
        $this->assertStringNotContainsString('super-secret-bulksms-key-9876', $settings->getMaskedApiKey());
        $this->assertStringEndsWith('9876', $settings->getMaskedApiKey());

        // Verify edit page response never leaks the plain API key
        $editResp = $this->actingAs($admin)->get(route('admin.sms.edit'))->assertOk();
        $editResp->assertDontSee('super-secret-bulksms-key-9876');

        $slot = VenueSlot::create([
            'slot_date' => '2026-12-30',
            'name' => 'Year End Gala',
            'start_at' => '2026-12-30 18:00:00',
            'end_at' => '2026-12-30 23:30:00',
            'base_fee_poisha' => 9000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        // Submit booking -> queues customer SMS only (admin switch is OFF)
        $bookResp = $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot->id,
            'guest_count' => 150,
            'event_type' => 'Gala',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Farhana Kabir',
            'customer_phone' => '01812345678',
        ])->assertCreated()->json('booking');

        $this->assertDatabaseCount('sms_logs', 1);
        $this->assertDatabaseHas('sms_logs', [
            'recipient_type' => 'customer',
            'recipient_phone' => '8801812345678',
            'event_key' => 'booking_submitted_customer',
            'status' => SmsLog::STATUS_ACCEPTED,
            'is_test_mode' => 1,
        ]);

        // Flip switches: customer OFF, admin ON -> new booking queues admin SMS only
        $settings->update([
            'customer_on_submit_enabled' => false,
            'admin_on_submit_enabled' => true,
        ]);

        $slot2 = VenueSlot::create([
            'slot_date' => '2026-12-31',
            'name' => 'New Year Eve',
            'start_at' => '2026-12-31 19:00:00',
            'end_at' => '2027-01-01 01:00:00',
            'base_fee_poisha' => 11000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot2->id,
            'guest_count' => 200,
            'event_type' => 'Celebration',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Rafiqul Islam',
            'customer_phone' => '01912345678',
        ])->assertCreated();

        $this->assertDatabaseCount('sms_logs', 2);
        $this->assertDatabaseHas('sms_logs', [
            'recipient_type' => 'admin',
            'recipient_phone' => '8801711112222',
            'event_key' => 'booking_submitted_admin',
            'status' => SmsLog::STATUS_ACCEPTED,
        ]);

        // Confirm first booking -> triggers customer_confirm SMS
        $booking1 = Booking::where('booking_reference', $bookResp['booking_reference'])->firstOrFail();
        $this->actingAs($admin)->post(route('admin.bookings.confirm', $booking1->id))->assertRedirect();

        $this->assertDatabaseHas('sms_logs', [
            'booking_id' => $booking1->id,
            'event_key' => 'booking_confirmed_customer',
            'status' => SmsLog::STATUS_ACCEPTED,
        ]);
    }

    public function test_live_bulksmsbd_adapter_handles_202_and_provider_errors_without_undoing_booking(): void
    {
        Http::fake([
            'https://bulksmsbd.net/api/smsapi' => Http::sequence()
                ->push(['response_code' => 202, 'message_id' => 'BD-MSG-777', 'success_message' => 'SMS Submitted Successfully'], 200)
                ->push(['response_code' => 1007, 'error_message' => 'Balance Insufficient'], 200),
        ]);

        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR, 'is_active' => true]);

        $settings = SmsSetting::current();
        $settings->test_mode = false;
        $settings->master_enabled = true;
        $settings->customer_on_submit_enabled = true;
        $settings->admin_on_submit_enabled = false;
        $settings->sender_id = 'MysticFalls';
        $settings->setApiKey('live-key-123456');
        $settings->save();

        // Test SMS succeeds with code 202 -> accepted
        $this->actingAs($admin)
            ->post(route('admin.sms.test'), [
                'test_phone' => '01755556666',
                'test_message' => 'Live check',
            ])
            ->assertSessionHas('success');

        $this->assertDatabaseHas('sms_logs', [
            'recipient_phone' => '8801755556666',
            'status' => SmsLog::STATUS_ACCEPTED,
            'provider_response_code' => '202',
            'provider_message_id' => 'BD-MSG-777',
            'is_test_mode' => 0,
        ]);

        // Booking still succeeds even when BulkSMSBD returns 1007 Balance Insufficient!
        $slot = VenueSlot::create([
            'slot_date' => '2027-01-05',
            'name' => 'Day Event',
            'start_at' => '2027-01-05 11:00:00',
            'end_at' => '2027-01-05 16:00:00',
            'base_fee_poisha' => 6000000,
            'status' => VenueSlot::STATUS_AVAILABLE,
        ]);

        $this->postJson(route('public.bookings.store'), [
            'venue_slot_id' => $slot->id,
            'guest_count' => 100,
            'event_type' => 'Lunch',
            'decoration_mode' => 'own',
            'catering_mode' => 'own',
            'customer_name' => 'Kamal Uddin',
            'customer_phone' => '01766667777',
        ])->assertCreated();

        $this->assertDatabaseHas('bookings', ['customer_name' => 'Kamal Uddin']);
        $this->assertDatabaseHas('sms_logs', [
            'recipient_phone' => '8801766667777',
            'status' => SmsLog::STATUS_FAILED,
            'provider_response_code' => '1007',
        ]);
    }
}
