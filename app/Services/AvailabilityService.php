<?php

namespace App\Services;

use App\Models\BlockedDate;
use App\Models\PricingRule;
use App\Models\SlotTemplate;
use App\Models\VenueSlot;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AvailabilityService
{
    public function __construct(
        private readonly PricingService $pricingService
    ) {
    }

    /**
     * Mark expired pending holds as expired so availability is immediately accurate.
     */
    public function expireStaleHolds(): int
    {
        if (! Schema::hasTable('bookings')) {
            return 0;
        }

        $now = CarbonImmutable::now('Asia/Dhaka');

        return DB::table('bookings')
            ->where('status', 'pending')
            ->whereNotNull('hold_expires_at')
            ->where('hold_expires_at', '<=', $now)
            ->update([
                'status' => 'expired',
                'expired_at' => $now,
                'updated_at' => $now,
            ]);
    }

    /**
     * Compute real start_at and end_at datetimes in Asia/Dhaka, supporting after-midnight end times.
     *
     * @return array{start_at: CarbonImmutable, end_at: CarbonImmutable, crosses_midnight: bool}
     */
    public function computeDatetimes(string $slotDate, string $startTime, string $endTime): array
    {
        $startAt = CarbonImmutable::parse("{$slotDate} {$startTime}", 'Asia/Dhaka');
        $endAt = CarbonImmutable::parse("{$slotDate} {$endTime}", 'Asia/Dhaka');
        $crossesMidnight = $endAt->lessThanOrEqualTo($startAt);

        if ($crossesMidnight) {
            $endAt = $endAt->addDay();
        }

        return [
            'start_at' => $startAt,
            'end_at' => $endAt,
            'crosses_midnight' => $crossesMidnight,
        ];
    }

    public function hasOverlappingSlot(CarbonInterface $startAt, CarbonInterface $endAt, ?int $ignoreSlotId = null): bool
    {
        return VenueSlot::query()
            ->when($ignoreSlotId !== null, fn ($q) => $q->where('id', '!=', $ignoreSlotId))
            ->where('start_at', '<', $endAt)
            ->where('end_at', '>', $startAt)
            ->exists();
    }

    public function hasActiveBookingOverlap(CarbonInterface $startAt, CarbonInterface $endAt, ?int $ignoreBookingId = null): bool
    {
        if (! Schema::hasTable('bookings')) {
            return false;
        }

        $now = CarbonImmutable::now('Asia/Dhaka');

        return DB::table('bookings')
            ->when($ignoreBookingId !== null, fn ($q) => $q->where('id', '!=', $ignoreBookingId))
            ->where('start_at', '<', $endAt)
            ->where('end_at', '>', $startAt)
            ->where(function ($q) use ($now) {
                $q->where('status', 'confirmed')
                    ->orWhere(function ($pending) use ($now) {
                        $pending->where('status', 'pending')
                            ->where(function ($exp) use ($now) {
                                $exp->whereNull('hold_expires_at')
                                    ->orWhere('hold_expires_at', '>', $now);
                            });
                    });
            })
            ->exists();
    }

    public function slotHasProtectedBookings(VenueSlot $slot): bool
    {
        if (! Schema::hasTable('bookings')) {
            return false;
        }

        $now = CarbonImmutable::now('Asia/Dhaka');

        return DB::table('bookings')
            ->where('venue_slot_id', $slot->id)
            ->where(function ($q) use ($now) {
                $q->where('status', 'confirmed')
                    ->orWhere(function ($pending) use ($now) {
                        $pending->where('status', 'pending')
                            ->where(function ($exp) use ($now) {
                                $exp->whereNull('hold_expires_at')
                                    ->orWhere('hold_expires_at', '>', $now);
                            });
                    });
            })
            ->exists();
    }

    /**
     * Build a preview of dates and statuses before applying bulk template assignment.
     *
     * @param array<int> $weekdays ISO-8601 day of week 1 (Mon) .. 7 (Sun)
     */
    public function previewTemplateGeneration(
        SlotTemplate $template,
        string $mode,
        ?string $singleDate,
        ?string $startDate,
        ?string $endDate,
        array $weekdays = []
    ): array {
        $dates = $this->expandDates($mode, $singleDate, $startDate, $endDate, $weekdays);
        $dateStrings = array_map(fn (CarbonImmutable $d) => $d->toDateString(), $dates);

        $blockedSet = BlockedDate::query()
            ->whereIn('block_date', $dateStrings)
            ->pluck('block_date')
            ->map(fn ($d) => CarbonImmutable::parse($d)->toDateString())
            ->flip()
            ->all();

        $existingByDateAndTemplate = VenueSlot::query()
            ->whereIn('slot_date', $dateStrings)
            ->where('slot_template_id', $template->id)
            ->get()
            ->keyBy(fn (VenueSlot $s) => $s->slot_date->toDateString());

        $preview = [];

        foreach ($dates as $date) {
            $dateStr = $date->toDateString();
            $times = $this->computeDatetimes($dateStr, $template->start_time, $template->end_time);
            $existingSameTemplate = $existingByDateAndTemplate->get($dateStr);
            $overlappingOther = $this->hasOverlappingSlot(
                $times['start_at'],
                $times['end_at'],
                $existingSameTemplate?->id
            );

            $action = 'create';
            $reason = null;

            if ($existingSameTemplate) {
                $action = 'skip_exists';
                $reason = 'Slot from this template already exists on this date';
            } elseif ($overlappingOther) {
                $action = 'skip_overlap';
                $reason = 'Overlaps with another slot on this date/time window';
            }

            $preview[] = [
                'date' => $dateStr,
                'weekday' => $date->format('D'),
                'start_at' => $times['start_at']->format('Y-m-d H:i'),
                'end_at' => $times['end_at']->format('Y-m-d H:i'),
                'crosses_midnight' => $times['crosses_midnight'],
                'is_date_blocked' => isset($blockedSet[$dateStr]),
                'action' => $action,
                'reason' => $reason,
            ];
        }

        return $preview;
    }

    /**
     * Apply template assignment to generated dates.
     *
     * @return array{created: int, skipped: int}
     */
    public function applyTemplateGeneration(
        SlotTemplate $template,
        string $mode,
        ?string $singleDate,
        ?string $startDate,
        ?string $endDate,
        array $weekdays = []
    ): array {
        $preview = $this->previewTemplateGeneration($template, $mode, $singleDate, $startDate, $endDate, $weekdays);

        $created = 0;
        $skipped = 0;

        DB::transaction(function () use ($preview, $template, &$created, &$skipped) {
            foreach ($preview as $row) {
                if ($row['action'] !== 'create') {
                    $skipped++;
                    continue;
                }

                VenueSlot::create([
                    'slot_template_id' => $template->id,
                    'slot_date' => $row['date'],
                    'name' => $template->name,
                    'start_at' => $row['start_at'] . ':00',
                    'end_at' => $row['end_at'] . ':00',
                    'base_fee_poisha' => $template->base_fee_poisha,
                    'status' => $row['is_date_blocked'] ? VenueSlot::STATUS_BLOCKED : VenueSlot::STATUS_AVAILABLE,
                    'block_reason' => $row['is_date_blocked'] ? 'Date blocked' : null,
                ]);
                $created++;
            }
        });

        return ['created' => $created, 'skipped' => $skipped];
    }

    /**
     * Return resolved slots for a date range with effective status and pricing.
     * When $publicOnly is true, strip any internal or booking-holder data.
     */
    public function getCalendarSlots(
        string $fromDate,
        string $toDate,
        ?int $slotTemplateId = null,
        ?string $statusFilter = null,
        bool $publicOnly = false
    ): Collection {
        $this->expireStaleHolds();

        $slots = VenueSlot::query()
            ->with('template:id,name')
            ->whereBetween('slot_date', [$fromDate, $toDate])
            ->when($slotTemplateId !== null, fn ($q) => $q->where('slot_template_id', $slotTemplateId))
            ->orderBy('slot_date')
            ->orderBy('start_at')
            ->get();

        if ($slots->isEmpty()) {
            return collect();
        }

        $blockedDates = BlockedDate::query()
            ->whereBetween('block_date', [$fromDate, $toDate])
            ->get()
            ->keyBy(fn (BlockedDate $b) => $b->block_date->toDateString());

        $activeRules = PricingRule::query()->where('is_active', true)->get();

        $minStart = $slots->min('start_at');
        $maxEnd = $slots->max('end_at');

        $activeBookings = collect();
        if (Schema::hasTable('bookings')) {
            $now = CarbonImmutable::now('Asia/Dhaka');
            $activeBookings = DB::table('bookings')
                ->where('start_at', '<', $maxEnd)
                ->where('end_at', '>', $minStart)
                ->where(function ($q) use ($now) {
                    $q->where('status', 'confirmed')
                        ->orWhere(function ($pending) use ($now) {
                            $pending->where('status', 'pending')
                                ->where(function ($exp) use ($now) {
                                    $exp->whereNull('hold_expires_at')
                                        ->orWhere('hold_expires_at', '>', $now);
                                });
                        });
                })
                ->get([
                    'id',
                    'venue_slot_id',
                    'booking_reference',
                    'status',
                    'start_at',
                    'end_at',
                    'hold_expires_at',
                    'customer_name',
                    'event_type',
                    'guest_count',
                ]);
        }

        $mapped = $slots->map(function (VenueSlot $slot) use ($blockedDates, $activeRules, $activeBookings, $publicOnly) {
            $dateStr = $slot->slot_date->toDateString();
            $blockedDate = $blockedDates->get($dateStr);
            $pricing = $this->pricingService->resolveSlotPrice($slot, $activeRules);

            // Check overlapping active bookings
            $overlapping = $activeBookings->filter(function ($b) use ($slot) {
                $bStart = CarbonImmutable::parse($b->start_at, 'Asia/Dhaka');
                $bEnd = CarbonImmutable::parse($b->end_at, 'Asia/Dhaka');

                return $bStart->lt($slot->end_at) && $bEnd->gt($slot->start_at);
            });

            $confirmedBooking = $overlapping->firstWhere('status', 'confirmed');
            $pendingBooking = $overlapping->firstWhere('status', 'pending');

            // Determine public status (available | pending | booked | unavailable) and admin status
            if ($blockedDate || $slot->status === VenueSlot::STATUS_BLOCKED) {
                $publicStatus = 'unavailable';
                $adminStatus = 'blocked';
            } elseif ($confirmedBooking || $slot->status === VenueSlot::STATUS_BOOKED_OFFLINE) {
                $publicStatus = 'booked';
                $adminStatus = $confirmedBooking ? 'booked' : 'booked_offline';
            } elseif ($pendingBooking) {
                $publicStatus = 'pending';
                $adminStatus = 'pending';
            } else {
                $publicStatus = 'available';
                $adminStatus = 'available';
            }

            $base = [
                'id' => $slot->id,
                'slot_template_id' => $slot->slot_template_id,
                'template_name' => $slot->template?->name,
                'slot_date' => $dateStr,
                'name' => $slot->name,
                'start_at' => $slot->start_at->format('Y-m-d H:i:s'),
                'end_at' => $slot->end_at->format('Y-m-d H:i:s'),
                'start_time_label' => $slot->start_at->format('g:i A'),
                'end_time_label' => $slot->end_at->format('g:i A') . ($slot->end_at->toDateString() !== $slot->start_at->toDateString() ? ' (+1d)' : ''),
                'crosses_midnight' => $slot->end_at->toDateString() !== $slot->start_at->toDateString(),
                'public_status' => $publicStatus,
                'resolved_price_poisha' => $pricing['price_poisha'],
                'resolved_price_formatted' => Money::formatBdt($pricing['price_poisha']),
            ];

            if ($publicOnly) {
                return $base;
            }

            $bookingBrief = null;
            $activeBooking = $confirmedBooking ?? $pendingBooking;
            if ($activeBooking) {
                $bookingBrief = [
                    'id' => $activeBooking->id,
                    'reference' => $activeBooking->booking_reference,
                    'status' => $activeBooking->status,
                    'customer_name' => $activeBooking->customer_name,
                    'event_type' => $activeBooking->event_type,
                    'guest_count' => $activeBooking->guest_count,
                    'hold_expires_at' => $activeBooking->hold_expires_at,
                ];
            }

            return [
                ...$base,
                'raw_status' => $slot->status,
                'admin_status' => $adminStatus,
                'is_date_blocked' => $blockedDate !== null,
                'block_reason' => $blockedDate?->reason ?? $slot->block_reason,
                'notes' => $slot->notes,
                'base_fee_poisha' => (int) $slot->base_fee_poisha,
                'price_source_code' => $pricing['source_code'],
                'price_source_label' => $pricing['source_label'],
                'active_booking' => $bookingBrief,
            ];
        });

        if ($statusFilter !== null && $statusFilter !== '') {
            $mapped = $mapped->filter(function ($item) use ($statusFilter, $publicOnly) {
                $key = $publicOnly ? 'public_status' : 'admin_status';

                return $item[$key] === $statusFilter;
            })->values();
        }

        return $mapped->values();
    }

    /**
     * @return array<CarbonImmutable>
     */
    private function expandDates(
        string $mode,
        ?string $singleDate,
        ?string $startDate,
        ?string $endDate,
        array $weekdays
    ): array {
        if ($mode === 'single' && $singleDate) {
            return [CarbonImmutable::parse($singleDate, 'Asia/Dhaka')];
        }

        if (! $startDate || ! $endDate) {
            return [];
        }

        $period = CarbonPeriod::create(
            CarbonImmutable::parse($startDate, 'Asia/Dhaka'),
            CarbonImmutable::parse($endDate, 'Asia/Dhaka')
        );

        $weekdayInts = array_map('intval', $weekdays);
        $dates = [];

        foreach ($period as $day) {
            $immutable = CarbonImmutable::instance($day);
            if ($mode === 'weekdays' && ! empty($weekdayInts)) {
                if (! in_array($immutable->dayOfWeekIso, $weekdayInts, true)) {
                    continue;
                }
            }
            $dates[] = $immutable;
        }

        return $dates;
    }
}
