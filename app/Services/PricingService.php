<?php

namespace App\Services;

use App\Models\PricingRule;
use App\Models\VenueSlot;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class PricingService
{
    /**
     * Resolve the venue fee for a dated slot using deterministic precedence:
     * 1. Exact date override (slot-specific > all-slots)
     * 2. Date-range override (slot-specific > all-slots)
     * 3. Month override for specific month & year (slot-specific > all-slots)
     * 4. Base slot fee
     *
     * @return array{price_poisha: int, source_code: string, source_label: string, rule_id: int|null}
     */
    public function resolveSlotPrice(VenueSlot $slot, ?Collection $activeRules = null): array
    {
        $slotDate = CarbonImmutable::parse($slot->slot_date, 'Asia/Dhaka');
        $dateStr = $slotDate->toDateString();
        $year = (int) $slotDate->year;
        $month = (int) $slotDate->month;
        $templateId = $slot->slot_template_id;

        if ($activeRules === null) {
            $activeRules = PricingRule::query()
                ->where('is_active', true)
                ->where(function ($q) use ($templateId) {
                    $q->whereNull('slot_template_id');
                    if ($templateId !== null) {
                        $q->orWhere('slot_template_id', $templateId);
                    }
                })
                ->get();
        }

        // Helper to pick slot-specific first, then all-slots within a candidate set.
        $pickSpecificity = function (Collection $candidates) use ($templateId): ?PricingRule {
            if ($templateId !== null) {
                $slotSpecific = $candidates->first(fn (PricingRule $r) => (int) $r->slot_template_id === (int) $templateId);
                if ($slotSpecific) {
                    return $slotSpecific;
                }
            }

            return $candidates->first(fn (PricingRule $r) => $r->slot_template_id === null);
        };

        // Level 1: Exact date
        $exactMatches = $activeRules->filter(function (PricingRule $r) use ($dateStr, $templateId) {
            if ($r->scope_type !== PricingRule::SCOPE_EXACT_DATE) {
                return false;
            }
            if ($r->slot_template_id !== null && (int) $r->slot_template_id !== (int) $templateId) {
                return false;
            }

            return $r->exact_date?->toDateString() === $dateStr;
        });

        if ($winner = $pickSpecificity($exactMatches)) {
            $spec = $winner->slot_template_id ? 'Slot-specific' : 'All slots';

            return [
                'price_poisha' => (int) $winner->price_poisha,
                'source_code' => $winner->slot_template_id ? 'exact_date_slot' : 'exact_date_all',
                'source_label' => "Exact Date ({$spec}): {$winner->name}",
                'rule_id' => $winner->id,
            ];
        }

        // Level 2: Date range
        $rangeMatches = $activeRules->filter(function (PricingRule $r) use ($dateStr, $templateId) {
            if ($r->scope_type !== PricingRule::SCOPE_DATE_RANGE) {
                return false;
            }
            if ($r->slot_template_id !== null && (int) $r->slot_template_id !== (int) $templateId) {
                return false;
            }

            $start = $r->start_date?->toDateString();
            $end = $r->end_date?->toDateString();

            return $start !== null && $end !== null && $dateStr >= $start && $dateStr <= $end;
        });

        if ($winner = $pickSpecificity($rangeMatches)) {
            $spec = $winner->slot_template_id ? 'Slot-specific' : 'All slots';

            return [
                'price_poisha' => (int) $winner->price_poisha,
                'source_code' => $winner->slot_template_id ? 'date_range_slot' : 'date_range_all',
                'source_label' => "Date Range ({$spec}): {$winner->name}",
                'rule_id' => $winner->id,
            ];
        }

        // Level 3: Specific Month & Year
        $monthMatches = $activeRules->filter(function (PricingRule $r) use ($year, $month, $templateId) {
            if ($r->scope_type !== PricingRule::SCOPE_MONTH) {
                return false;
            }
            if ($r->slot_template_id !== null && (int) $r->slot_template_id !== (int) $templateId) {
                return false;
            }

            return (int) $r->year === $year && (int) $r->month === $month;
        });

        if ($winner = $pickSpecificity($monthMatches)) {
            $spec = $winner->slot_template_id ? 'Slot-specific' : 'All slots';

            return [
                'price_poisha' => (int) $winner->price_poisha,
                'source_code' => $winner->slot_template_id ? 'month_slot' : 'month_all',
                'source_label' => "Month Override ({$spec}): {$winner->name}",
                'rule_id' => $winner->id,
            ];
        }

        // Level 4: Base slot fee
        return [
            'price_poisha' => (int) $slot->base_fee_poisha,
            'source_code' => 'base_fee',
            'source_label' => 'Base Slot Fee',
            'rule_id' => null,
        ];
    }

    /**
     * Find any equally specific overlapping active pricing rule.
     */
    public function findConflictingRule(array $attributes, ?int $ignoreRuleId = null): ?PricingRule
    {
        if (! ($attributes['is_active'] ?? true)) {
            return null;
        }

        $scope = $attributes['scope_type'];
        $templateId = $attributes['slot_template_id'] ?: null;

        $query = PricingRule::query()
            ->where('is_active', true)
            ->where('scope_type', $scope)
            ->when($ignoreRuleId !== null, fn ($q) => $q->where('id', '!=', $ignoreRuleId))
            ->when(
                $templateId !== null,
                fn ($q) => $q->where('slot_template_id', $templateId),
                fn ($q) => $q->whereNull('slot_template_id')
            );

        if ($scope === PricingRule::SCOPE_EXACT_DATE) {
            return $query->whereDate('exact_date', $attributes['exact_date'])->first();
        }

        if ($scope === PricingRule::SCOPE_DATE_RANGE) {
            return $query
                ->whereDate('start_date', '<=', $attributes['end_date'])
                ->whereDate('end_date', '>=', $attributes['start_date'])
                ->first();
        }

        if ($scope === PricingRule::SCOPE_MONTH) {
            return $query
                ->where('year', (int) $attributes['year'])
                ->where('month', (int) $attributes['month'])
                ->first();
        }

        return null;
    }
}
