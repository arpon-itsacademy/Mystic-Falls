<?php

namespace App\Services;

use App\Exceptions\PriceChangedException;
use App\Exceptions\SlotUnavailableException;
use App\Models\BlockedDate;
use App\Models\Booking;
use App\Models\BookingPayment;
use App\Models\SiteSetting;
use App\Models\User;
use App\Models\Venue;
use App\Models\VenueSlot;
use App\Support\PhoneNormalizer;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    public function __construct(
        private readonly AvailabilityService $availabilityService,
        private readonly QuoteService $quoteService
    ) {
    }

    /**
     * Create a booking atomically with venue row-level locking, overlap verification,
     * idempotency protection, and price-change detection.
     */
    public function createBooking(array $payload, ?User $adminUser = null): Booking
    {
        $isManual = $adminUser !== null && (bool) ($payload['is_manual'] ?? false);
        $initialStatus = $isManual && ($payload['initial_status'] ?? 'pending') === Booking::STATUS_CONFIRMED
            ? Booking::STATUS_CONFIRMED
            : Booking::STATUS_PENDING;

        $idempotencyKey = ! empty($payload['idempotency_key']) ? trim((string) $payload['idempotency_key']) : null;
        $expectedQuoteHash = ! empty($payload['expected_quote_hash']) ? trim((string) $payload['expected_quote_hash']) : null;
        $normalizedPhone = PhoneNormalizer::normalizeBdMobile((string) $payload['customer_phone']);

        return DB::transaction(function () use ($payload, $adminUser, $isManual, $initialStatus, $idempotencyKey, $expectedQuoteHash, $normalizedPhone) {
            // Ensure single venue row exists, then lock it to serialize all booking writes across the venue.
            $venue = Venue::query()->lockForUpdate()->first();
            if (! $venue) {
                $venue = Venue::current();
                $venue = Venue::query()->whereKey($venue->id)->lockForUpdate()->first();
            }

            // Idempotent replay check inside the locked transaction.
            if ($idempotencyKey !== null) {
                $existing = Booking::query()
                    ->with('items')
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();

                if ($existing) {
                    return $existing;
                }
            }

            // Clean up any expired holds inside the same transaction.
            $this->availabilityService->expireStaleHolds();

            $slot = VenueSlot::query()->lockForUpdate()->findOrFail((int) $payload['venue_slot_id']);
            $slotDateStr = $slot->slot_date->toDateString();

            $isDateBlocked = BlockedDate::query()->whereDate('block_date', $slotDateStr)->exists();
            if ($isDateBlocked || $slot->status !== VenueSlot::STATUS_AVAILABLE) {
                $refreshed = $this->availabilityService
                    ->getCalendarSlots($slotDateStr, $slotDateStr, null, null, ! $isManual)
                    ->all();

                throw new SlotUnavailableException(
                    'This time slot is no longer available for booking. Please select another open slot.',
                    $refreshed
                );
            }

            if ($this->availabilityService->hasActiveBookingOverlap($slot->start_at, $slot->end_at)) {
                $refreshed = $this->availabilityService
                    ->getCalendarSlots($slotDateStr, $slotDateStr, null, null, ! $isManual)
                    ->all();

                throw new SlotUnavailableException(
                    'Another booking or active hold already covers this time window. Please choose another available slot.',
                    $refreshed
                );
            }

            $quote = $this->quoteService->calculate([
                'venue_slot_id' => $slot->id,
                'guest_count' => (int) $payload['guest_count'],
                'decoration_mode' => $payload['decoration_mode'] ?? 'own',
                'decoration_package_id' => $payload['decoration_package_id'] ?? null,
                'catering_mode' => $payload['catering_mode'] ?? 'own',
                'catering_menu_id' => $payload['catering_menu_id'] ?? null,
                'catering_addon_item_ids' => $payload['catering_addon_item_ids'] ?? [],
                'catering_custom_item_ids' => $payload['catering_custom_item_ids'] ?? [],
                'extra_ids' => $payload['extra_ids'] ?? [],
                'allow_unpublished' => $isManual,
            ]);

            if ($expectedQuoteHash !== null && ! hash_equals($quote['quote_hash'], $expectedQuoteHash)) {
                throw new PriceChangedException(
                    'Pricing or package details were updated while you were reviewing your booking. Please review the updated total and submit again.',
                    $quote
                );
            }

            $now = CarbonImmutable::now('Asia/Dhaka');
            $holdMinutes = (int) (SiteSetting::resolved()['booking']['pending_hold_minutes'] ?? 60);

            $booking = Booking::create([
                'booking_reference' => $this->generateUniqueReference($now),
                'idempotency_key' => $idempotencyKey,
                'venue_slot_id' => $slot->id,
                'slot_date' => $slotDateStr,
                'slot_name' => $slot->name,
                'start_at' => $slot->start_at,
                'end_at' => $slot->end_at,
                'status' => $initialStatus,
                'hold_expires_at' => $initialStatus === Booking::STATUS_PENDING ? $now->addMinutes(max(5, $holdMinutes)) : null,
                'confirmed_at' => $initialStatus === Booking::STATUS_CONFIRMED ? $now : null,
                'customer_name' => trim((string) $payload['customer_name']),
                'customer_phone_raw' => trim((string) $payload['customer_phone']),
                'customer_phone_normalized' => $normalizedPhone,
                'customer_email' => ! empty($payload['customer_email']) ? trim((string) $payload['customer_email']) : null,
                'event_type' => trim((string) $payload['event_type']),
                'guest_count' => (int) $payload['guest_count'],
                'customer_notes' => $payload['customer_notes'] ?? null,
                'internal_notes' => $isManual ? ($payload['internal_notes'] ?? null) : null,
                'decoration_mode' => $quote['decoration_mode'],
                'decoration_package_id' => $quote['decoration_package_id'],
                'decoration_snapshot' => $quote['decoration_snapshot'],
                'catering_mode' => $quote['catering_mode'],
                'catering_menu_id' => $quote['catering_menu_id'],
                'catering_snapshot' => $quote['catering_snapshot'],
                'venue_fee_poisha' => $quote['venue_fee_poisha'],
                'venue_fee_source' => $quote['venue_fee_source'],
                'decoration_fee_poisha' => $quote['decoration_fee_poisha'],
                'catering_fee_poisha' => $quote['catering_fee_poisha'],
                'extras_fee_poisha' => $quote['extras_fee_poisha'],
                'admin_fee_poisha' => $quote['admin_fee_poisha'],
                'discount_poisha' => $quote['discount_poisha'],
                'grand_total_poisha' => $quote['grand_total_poisha'],
                'quote_hash' => $quote['quote_hash'],
                'payment_status' => Booking::PAYMENT_UNPAID,
                'amount_paid_poisha' => 0,
                'created_by_user_id' => $adminUser?->id,
                'reviewed_by_user_id' => $initialStatus === Booking::STATUS_CONFIRMED ? $adminUser?->id : null,
            ]);

            foreach ($quote['items'] as $item) {
                $booking->items()->create($item);
            }

            DB::afterCommit(function () use ($booking, $initialStatus, $isManual) {
                $this->dispatchPostCommitNotifications($booking->fresh(), $initialStatus, $isManual);
            });

            return $booking->load('items');
        });
    }

    /**
     * Confirm a pending booking. Revalidates hold ownership and rejects expired holds
     * unless $recheckAvailability is explicitly true and the slot is still free.
     */
    public function confirmBooking(Booking $booking, User $adminUser, bool $recheckAvailability = false): Booking
    {
        $this->availabilityService->expireStaleHolds();

        return DB::transaction(function () use ($booking, $adminUser, $recheckAvailability) {
            $venue = Venue::query()->lockForUpdate()->first();
            if (! $venue) {
                $venue = Venue::current();
                Venue::query()->whereKey($venue->id)->lockForUpdate()->first();
            }

            $this->availabilityService->expireStaleHolds();

            $locked = Booking::query()->lockForUpdate()->findOrFail($booking->id);

            if ($locked->status === Booking::STATUS_CONFIRMED) {
                return $locked;
            }

            if (in_array($locked->status, [Booking::STATUS_DECLINED, Booking::STATUS_CANCELLED], true)) {
                throw new SlotUnavailableException('Declined or cancelled bookings cannot be confirmed.');
            }

            $wasExpired = $locked->status === Booking::STATUS_EXPIRED || $locked->isHoldExpired();
            if ($wasExpired && ! $recheckAvailability) {
                throw new SlotUnavailableException(
                    'This pending hold has expired. Use "Recheck Availability & Confirm" to verify the slot is still free before confirming.'
                );
            }

            $slot = VenueSlot::query()->lockForUpdate()->findOrFail($locked->venue_slot_id);
            $isDateBlocked = BlockedDate::query()->whereDate('block_date', $slot->slot_date->toDateString())->exists();

            if ($isDateBlocked || $slot->status !== VenueSlot::STATUS_AVAILABLE) {
                throw new SlotUnavailableException('The slot is currently blocked or marked booked offline and cannot be confirmed.');
            }

            if ($this->availabilityService->hasActiveBookingOverlap($locked->start_at, $locked->end_at, $locked->id)) {
                throw new SlotUnavailableException('Another active booking or hold now overlaps this slot.');
            }

            $now = CarbonImmutable::now('Asia/Dhaka');
            $locked->update([
                'status' => Booking::STATUS_CONFIRMED,
                'confirmed_at' => $now,
                'hold_expires_at' => null,
                'reviewed_by_user_id' => $adminUser->id,
            ]);

            DB::afterCommit(function () use ($locked) {
                $this->dispatchPostCommitConfirmationSms($locked->fresh());
            });

            return $locked->fresh(['items', 'payments']);
        });
    }

    public function declineBooking(Booking $booking, User $adminUser, ?string $internalNotes = null): Booking
    {
        return DB::transaction(function () use ($booking, $adminUser, $internalNotes) {
            $locked = Booking::query()->lockForUpdate()->findOrFail($booking->id);

            if (! in_array($locked->status, [Booking::STATUS_PENDING, Booking::STATUS_EXPIRED], true)) {
                throw new SlotUnavailableException('Only pending or expired bookings can be declined.');
            }

            $locked->update([
                'status' => Booking::STATUS_DECLINED,
                'declined_at' => CarbonImmutable::now('Asia/Dhaka'),
                'hold_expires_at' => null,
                'reviewed_by_user_id' => $adminUser->id,
                'internal_notes' => $internalNotes !== null ? $internalNotes : $locked->internal_notes,
            ]);

            return $locked->fresh();
        });
    }

    public function cancelBooking(Booking $booking, User $adminUser, ?string $internalNotes = null): Booking
    {
        return DB::transaction(function () use ($booking, $adminUser, $internalNotes) {
            $locked = Booking::query()->lockForUpdate()->findOrFail($booking->id);

            if (in_array($locked->status, [Booking::STATUS_DECLINED, Booking::STATUS_CANCELLED], true)) {
                return $locked;
            }

            $locked->update([
                'status' => Booking::STATUS_CANCELLED,
                'cancelled_at' => CarbonImmutable::now('Asia/Dhaka'),
                'hold_expires_at' => null,
                'reviewed_by_user_id' => $adminUser->id,
                'internal_notes' => $internalNotes !== null ? $internalNotes : $locked->internal_notes,
            ]);

            return $locked->fresh();
        });
    }

    public function recordPayment(Booking $booking, User $adminUser, array $data): BookingPayment
    {
        return DB::transaction(function () use ($booking, $adminUser, $data) {
            $locked = Booking::query()->lockForUpdate()->findOrFail($booking->id);

            $payment = $locked->payments()->create([
                'payment_type' => $data['payment_type'],
                'amount_poisha' => (int) $data['amount_poisha'],
                'payment_method' => $data['payment_method'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'paid_at' => CarbonImmutable::parse($data['paid_at'], 'Asia/Dhaka'),
                'recorded_by_user_id' => $adminUser->id,
            ]);

            $payments = $locked->payments()->get();
            $totalPaid = $payments
                ->where('payment_type', BookingPayment::TYPE_PAYMENT)
                ->sum('amount_poisha');
            $totalRefunded = $payments
                ->where('payment_type', BookingPayment::TYPE_REFUND)
                ->sum('amount_poisha');

            $netPaid = (int) ($totalPaid - $totalRefunded);

            if ($totalRefunded > 0 && $netPaid <= 0) {
                $status = Booking::PAYMENT_REFUNDED;
            } elseif ($netPaid <= 0) {
                $status = Booking::PAYMENT_UNPAID;
            } elseif ($netPaid >= (int) $locked->grand_total_poisha) {
                $status = Booking::PAYMENT_PAID;
            } else {
                $status = Booking::PAYMENT_PARTIAL;
            }

            $locked->update([
                'amount_paid_poisha' => $netPaid,
                'payment_status' => $status,
            ]);

            return $payment;
        });
    }

    protected function dispatchPostCommitNotifications(Booking $booking, string $initialStatus, bool $isManual): void
    {
        if (class_exists(\App\Services\SmsNotificationService::class)) {
            app(\App\Services\SmsNotificationService::class)->handleBookingCreated($booking, $initialStatus, $isManual);
        }
    }

    protected function dispatchPostCommitConfirmationSms(Booking $booking): void
    {
        if (class_exists(\App\Services\SmsNotificationService::class)) {
            app(\App\Services\SmsNotificationService::class)->handleBookingConfirmed($booking);
        }
    }

    private function generateUniqueReference(CarbonImmutable $now): string
    {
        $prefix = 'MF-' . $now->format('Ymd') . '-';

        do {
            $ref = $prefix . strtoupper(Str::random(4));
        } while (Booking::query()->where('booking_reference', $ref)->exists());

        return $ref;
    }
}
