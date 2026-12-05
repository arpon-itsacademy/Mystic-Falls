<?php

namespace App\Services;

use App\Exceptions\InvalidQuoteException;
use App\Models\BookingExtra;
use App\Models\CateringGuestTier;
use App\Models\CateringItem;
use App\Models\CateringMenu;
use App\Models\CateringMenuItem;
use App\Models\DecorationPackage;
use App\Models\SiteSetting;
use App\Models\VenueSlot;
use App\Support\Money;
use Illuminate\Support\Collection;

class QuoteService
{
    public function __construct(
        private readonly PricingService $pricingService
    ) {
    }

    /**
     * Resolve per-person price & eligibility for a menu or item given guest_count.
     *
     * @param Collection<int, CateringGuestTier> $tiers
     * @return array{eligible: bool, price_per_person_poisha: int, reason: string|null, range_label: string|null}
     */
    public function resolveGuestTierPricing(Collection $tiers, int $basePricePoisha, int $guestCount): array
    {
        if ($tiers->isEmpty()) {
            return [
                'eligible' => true,
                'price_per_person_poisha' => $basePricePoisha,
                'reason' => null,
                'range_label' => null,
            ];
        }

        $minBound = (int) $tiers->min('min_guests');
        $hasUnbounded = $tiers->contains(fn (CateringGuestTier $t) => $t->max_guests === null);
        $maxBound = $hasUnbounded ? null : (int) $tiers->max('max_guests');
        $rangeLabel = $maxBound !== null ? "{$minBound}–{$maxBound} guests" : "{$minBound}+ guests";

        $matching = $tiers->first(function (CateringGuestTier $tier) use ($guestCount) {
            return $guestCount >= $tier->min_guests
                && ($tier->max_guests === null || $guestCount <= $tier->max_guests);
        });

        if (! $matching) {
            return [
                'eligible' => false,
                'price_per_person_poisha' => $basePricePoisha,
                'reason' => "Available for {$rangeLabel} (entered {$guestCount}).",
                'range_label' => $rangeLabel,
            ];
        }

        return [
            'eligible' => true,
            'price_per_person_poisha' => (int) $matching->price_per_person_poisha,
            'reason' => null,
            'range_label' => $rangeLabel,
        ];
    }

    /**
     * Validate that a list of guest tiers has non-overlapping, valid min/max bounds.
     *
     * @param array<int, array{min_guests: int, max_guests: int|null, price_per_person_bdt?: mixed, price_per_person_poisha?: int}> $tiers
     */
    public static function validateTierBoundaries(array $tiers): ?string
    {
        if (empty($tiers)) {
            return null;
        }

        $normalized = [];
        foreach ($tiers as $idx => $tier) {
            $min = (int) ($tier['min_guests'] ?? 0);
            $max = isset($tier['max_guests']) && $tier['max_guests'] !== '' && $tier['max_guests'] !== null
                ? (int) $tier['max_guests']
                : null;

            if ($min < 1) {
                return 'Tier minimum guests must be at least 1.';
            }
            if ($max !== null && $max < $min) {
                return 'Tier maximum guests must be greater than or equal to minimum guests.';
            }

            $normalized[] = ['min' => $min, 'max' => $max, 'idx' => $idx];
        }

        usort($normalized, fn ($a, $b) => $a['min'] <=> $b['min']);

        for ($i = 0; $i < count($normalized) - 1; $i++) {
            $curr = $normalized[$i];
            $next = $normalized[$i + 1];

            if ($curr['max'] === null || $curr['max'] >= $next['min']) {
                return "Guest-count tiers overlap between {$curr['min']}–" . ($curr['max'] ?? '∞') . " and {$next['min']}–" . ($next['max'] ?? '∞') . '.';
            }
        }

        return null;
    }

    /**
     * Calculate authoritative itemized quote on the server.
     *
     * @param array{
     *   venue_slot_id: int,
     *   guest_count: int,
     *   decoration_mode?: string,
     *   decoration_package_id?: int|null,
     *   catering_mode?: string,
     *   catering_menu_id?: int|null,
     *   catering_addon_item_ids?: array<int>,
     *   catering_custom_item_ids?: array<int>,
     *   extra_ids?: array<int>,
     *   allow_unpublished?: bool
     * } $input
     */
    public function calculate(array $input): array
    {
        $guestCount = max(1, (int) ($input['guest_count'] ?? 1));
        $allowUnpublished = (bool) ($input['allow_unpublished'] ?? false);

        $slot = VenueSlot::findOrFail((int) $input['venue_slot_id']);
        $slotPricing = $this->pricingService->resolveSlotPrice($slot);
        $venueFeePoisha = (int) $slotPricing['price_poisha'];

        $items = [];
        $items[] = [
            'item_type' => 'venue',
            'title' => "Venue Hire — {$slot->name} ({$slot->slot_date->toDateString()})",
            'quantity' => 1,
            'unit_price_poisha' => $venueFeePoisha,
            'total_price_poisha' => $venueFeePoisha,
            'meta_json' => [
                'venue_slot_id' => $slot->id,
                'source_code' => $slotPricing['source_code'],
                'source_label' => $slotPricing['source_label'],
            ],
        ];

        // Decoration
        $decorationMode = ($input['decoration_mode'] ?? 'own') === 'package' ? 'package' : 'own';
        $decorationPackage = null;
        $decorationFeePoisha = 0;
        $decorationSnapshot = ['mode' => $decorationMode];

        if ($decorationMode === 'package') {
            $packageId = (int) ($input['decoration_package_id'] ?? 0);
            if ($packageId <= 0) {
                throw new InvalidQuoteException('Please select a decoration package or choose your own decoration.');
            }

            $packageQuery = DecorationPackage::query()->where('id', $packageId)->where('is_active', true);
            if (! $allowUnpublished) {
                $packageQuery->where('is_published', true);
            }
            $decorationPackage = $packageQuery->first();

            if (! $decorationPackage) {
                throw new InvalidQuoteException('Selected decoration package is no longer available.');
            }

            $decorationFeePoisha = (int) $decorationPackage->price_poisha;
            $decorationSnapshot = [
                'mode' => 'package',
                'package_id' => $decorationPackage->id,
                'name' => $decorationPackage->name,
                'included_services' => $decorationPackage->included_services ?? [],
                'price_poisha' => $decorationFeePoisha,
            ];

            $items[] = [
                'item_type' => 'decoration',
                'title' => "Decoration — {$decorationPackage->name}",
                'quantity' => 1,
                'unit_price_poisha' => $decorationFeePoisha,
                'total_price_poisha' => $decorationFeePoisha,
                'meta_json' => ['decoration_package_id' => $decorationPackage->id],
            ];
        }

        // Catering
        $cateringMode = in_array($input['catering_mode'] ?? 'own', ['own', 'preset', 'custom'], true)
            ? $input['catering_mode']
            : 'own';
        $cateringMenu = null;
        $cateringFeePoisha = 0;
        $cateringSnapshot = ['mode' => $cateringMode, 'guest_count' => $guestCount];

        if ($cateringMode === 'preset') {
            $menuId = (int) ($input['catering_menu_id'] ?? 0);
            if ($menuId <= 0) {
                throw new InvalidQuoteException('Please select a preset catering menu.');
            }

            $menuQuery = CateringMenu::query()
                ->with(['guestTiers', 'menuItems.item.guestTiers'])
                ->where('id', $menuId)
                ->where('is_active', true);

            if (! $allowUnpublished) {
                $menuQuery->where('is_published', true);
            }

            $cateringMenu = $menuQuery->first();
            if (! $cateringMenu) {
                throw new InvalidQuoteException('Selected catering menu is no longer available.');
            }

            $tierCheck = $this->resolveGuestTierPricing(
                $cateringMenu->guestTiers,
                (int) $cateringMenu->base_price_per_person_poisha,
                $guestCount
            );

            if (! $tierCheck['eligible']) {
                throw new InvalidQuoteException("{$cateringMenu->name}: {$tierCheck['reason']}");
            }

            $perPersonPoisha = $tierCheck['price_per_person_poisha'];
            $menuTotalPoisha = $perPersonPoisha * $guestCount;
            $cateringFeePoisha += $menuTotalPoisha;

            $includedItems = $cateringMenu->menuItems
                ->where('inclusion_type', CateringMenuItem::INCLUSION_INCLUDED)
                ->map(fn (CateringMenuItem $mi) => [
                    'id' => $mi->catering_item_id,
                    'name' => $mi->item?->name,
                ])
                ->values()
                ->all();

            $includedItemIds = collect($includedItems)->pluck('id')->all();

            $items[] = [
                'item_type' => 'catering_menu',
                'title' => "Catering Preset — {$cateringMenu->name}",
                'quantity' => $guestCount,
                'unit_price_poisha' => $perPersonPoisha,
                'total_price_poisha' => $menuTotalPoisha,
                'meta_json' => [
                    'catering_menu_id' => $cateringMenu->id,
                    'included_items' => $includedItems,
                ],
            ];

            // Eligible add-ons ONLY; never double-charge included items.
            $requestedAddonIds = collect($input['catering_addon_item_ids'] ?? [])
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->reject(fn ($id) => in_array($id, $includedItemIds, true))
                ->values()
                ->all();

            $selectedAddonsSnapshot = [];
            if (! empty($requestedAddonIds)) {
                $eligibleAddons = $cateringMenu->menuItems
                    ->where('inclusion_type', CateringMenuItem::INCLUSION_ADDON)
                    ->whereIn('catering_item_id', $requestedAddonIds);

                foreach ($eligibleAddons as $menuAddon) {
                    $addonItem = $menuAddon->item;
                    if (! $addonItem || ! $addonItem->is_active) {
                        continue;
                    }

                    $addonUnitPoisha = $menuAddon->addon_price_per_person_poisha !== null
                        ? (int) $menuAddon->addon_price_per_person_poisha
                        : $this->resolveGuestTierPricing(
                            $addonItem->guestTiers,
                            (int) $addonItem->price_per_person_poisha,
                            $guestCount
                        )['price_per_person_poisha'];

                    $addonTotal = $addonUnitPoisha * $guestCount;
                    $cateringFeePoisha += $addonTotal;

                    $selectedAddonsSnapshot[] = [
                        'id' => $addonItem->id,
                        'name' => $addonItem->name,
                        'unit_price_poisha' => $addonUnitPoisha,
                        'total_price_poisha' => $addonTotal,
                    ];

                    $items[] = [
                        'item_type' => 'catering_addon',
                        'title' => "Catering Add-on — {$addonItem->name}",
                        'quantity' => $guestCount,
                        'unit_price_poisha' => $addonUnitPoisha,
                        'total_price_poisha' => $addonTotal,
                        'meta_json' => ['catering_item_id' => $addonItem->id],
                    ];
                }
            }

            $cateringSnapshot = [
                'mode' => 'preset',
                'guest_count' => $guestCount,
                'menu_id' => $cateringMenu->id,
                'menu_name' => $cateringMenu->name,
                'per_person_poisha' => $perPersonPoisha,
                'included_items' => $includedItems,
                'addons' => $selectedAddonsSnapshot,
            ];
        } elseif ($cateringMode === 'custom') {
            $customItemIds = collect($input['catering_custom_item_ids'] ?? [])
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values()
                ->all();

            if (empty($customItemIds)) {
                throw new InvalidQuoteException('Please select at least one catering item for custom catering.');
            }

            $customItems = CateringItem::query()
                ->with('guestTiers')
                ->whereIn('id', $customItemIds)
                ->where('is_active', true)
                ->where('allow_custom_selection', true)
                ->orderBy('sort_order')
                ->get();

            if ($customItems->count() !== count($customItemIds)) {
                throw new InvalidQuoteException('One or more selected custom catering items are unavailable.');
            }

            $customSnapshot = [];
            foreach ($customItems as $item) {
                $tierCheck = $this->resolveGuestTierPricing(
                    $item->guestTiers,
                    (int) $item->price_per_person_poisha,
                    $guestCount
                );

                if (! $tierCheck['eligible']) {
                    throw new InvalidQuoteException("{$item->name}: {$tierCheck['reason']}");
                }

                $unitPoisha = $tierCheck['price_per_person_poisha'];
                $lineTotal = $unitPoisha * $guestCount;
                $cateringFeePoisha += $lineTotal;

                $customSnapshot[] = [
                    'id' => $item->id,
                    'name' => $item->name,
                    'unit_price_poisha' => $unitPoisha,
                    'total_price_poisha' => $lineTotal,
                ];

                $items[] = [
                    'item_type' => 'catering_custom_item',
                    'title' => "Custom Catering — {$item->name}",
                    'quantity' => $guestCount,
                    'unit_price_poisha' => $unitPoisha,
                    'total_price_poisha' => $lineTotal,
                    'meta_json' => ['catering_item_id' => $item->id],
                ];
            }

            $cateringSnapshot = [
                'mode' => 'custom',
                'guest_count' => $guestCount,
                'items' => $customSnapshot,
            ];
        }

        // Optional Extras + Automatic Fees & Discounts
        $subtotalPoisha = $venueFeePoisha + $decorationFeePoisha + $cateringFeePoisha;
        $requestedExtraIds = collect($input['extra_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $activeExtras = BookingExtra::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $extrasFeePoisha = 0;
        $adminFeePoisha = 0;
        $discountPoisha = 0;

        foreach ($activeExtras as $extra) {
            if ($extra->is_optional && ! in_array($extra->id, $requestedExtraIds, true)) {
                continue;
            }

            $lineTotal = match ($extra->pricing_type) {
                BookingExtra::PRICING_PER_GUEST => (int) $extra->amount_poisha * $guestCount,
                BookingExtra::PRICING_PERCENTAGE => (int) intdiv($subtotalPoisha * (int) $extra->percentage_bps, 10000),
                default => (int) $extra->amount_poisha,
            };

            if ($lineTotal === 0) {
                continue;
            }

            if ($extra->is_discount) {
                $discountPoisha += $lineTotal;
                $items[] = [
                    'item_type' => 'discount',
                    'title' => $extra->name,
                    'quantity' => 1,
                    'unit_price_poisha' => -$lineTotal,
                    'total_price_poisha' => -$lineTotal,
                    'meta_json' => ['booking_extra_id' => $extra->id],
                ];
            } elseif ($extra->is_optional) {
                $extrasFeePoisha += $lineTotal;
                $items[] = [
                    'item_type' => 'extra',
                    'title' => $extra->name,
                    'quantity' => $extra->pricing_type === BookingExtra::PRICING_PER_GUEST ? $guestCount : 1,
                    'unit_price_poisha' => $extra->pricing_type === BookingExtra::PRICING_PER_GUEST ? (int) $extra->amount_poisha : $lineTotal,
                    'total_price_poisha' => $lineTotal,
                    'meta_json' => ['booking_extra_id' => $extra->id],
                ];
            } else {
                $adminFeePoisha += $lineTotal;
                $items[] = [
                    'item_type' => 'fee',
                    'title' => $extra->name,
                    'quantity' => 1,
                    'unit_price_poisha' => $lineTotal,
                    'total_price_poisha' => $lineTotal,
                    'meta_json' => ['booking_extra_id' => $extra->id],
                ];
            }
        }

        // Global admin fee & default discount from SiteSetting
        $bookingSettings = SiteSetting::resolved()['booking'] ?? [];
        $globalFeePoisha = (int) ($bookingSettings['admin_fee_poisha'] ?? 0);
        if ($globalFeePoisha > 0) {
            $adminFeePoisha += $globalFeePoisha;
            $items[] = [
                'item_type' => 'fee',
                'title' => (string) ($bookingSettings['admin_fee_label'] ?? 'Venue Service Charge'),
                'quantity' => 1,
                'unit_price_poisha' => $globalFeePoisha,
                'total_price_poisha' => $globalFeePoisha,
                'meta_json' => ['source' => 'site_setting'],
            ];
        }

        $globalDiscountPoisha = (int) ($bookingSettings['default_discount_poisha'] ?? 0);
        if ($globalDiscountPoisha > 0) {
            $discountPoisha += $globalDiscountPoisha;
            $items[] = [
                'item_type' => 'discount',
                'title' => (string) ($bookingSettings['default_discount_label'] ?? 'Courtesy Discount'),
                'quantity' => 1,
                'unit_price_poisha' => -$globalDiscountPoisha,
                'total_price_poisha' => -$globalDiscountPoisha,
                'meta_json' => ['source' => 'site_setting'],
            ];
        }

        $grossTotal = $venueFeePoisha + $decorationFeePoisha + $cateringFeePoisha + $extrasFeePoisha + $adminFeePoisha;
        $appliedDiscount = min($grossTotal, $discountPoisha);
        $grandTotalPoisha = max(0, $grossTotal - $appliedDiscount);

        $hashPayload = [
            'venue_slot_id' => $slot->id,
            'guest_count' => $guestCount,
            'venue_fee_poisha' => $venueFeePoisha,
            'decoration_fee_poisha' => $decorationFeePoisha,
            'catering_fee_poisha' => $cateringFeePoisha,
            'extras_fee_poisha' => $extrasFeePoisha,
            'admin_fee_poisha' => $adminFeePoisha,
            'discount_poisha' => $appliedDiscount,
            'grand_total_poisha' => $grandTotalPoisha,
            'items' => array_map(fn ($i) => [
                $i['item_type'],
                $i['title'],
                $i['quantity'],
                $i['total_price_poisha'],
            ], $items),
        ];

        $quoteHash = hash('sha256', json_encode($hashPayload, JSON_THROW_ON_ERROR));

        return [
            'venue_slot' => [
                'id' => $slot->id,
                'slot_date' => $slot->slot_date->toDateString(),
                'name' => $slot->name,
                'start_at' => $slot->start_at->format('Y-m-d H:i:s'),
                'end_at' => $slot->end_at->format('Y-m-d H:i:s'),
                'start_time_label' => $slot->start_at->format('g:i A'),
                'end_time_label' => $slot->end_at->format('g:i A') . ($slot->end_at->toDateString() !== $slot->start_at->toDateString() ? ' (+1d)' : ''),
            ],
            'guest_count' => $guestCount,
            'decoration_mode' => $decorationMode,
            'decoration_package_id' => $decorationPackage?->id,
            'decoration_snapshot' => $decorationSnapshot,
            'catering_mode' => $cateringMode,
            'catering_menu_id' => $cateringMenu?->id,
            'catering_snapshot' => $cateringSnapshot,
            'venue_fee_poisha' => $venueFeePoisha,
            'venue_fee_source' => $slotPricing['source_code'],
            'venue_fee_source_label' => $slotPricing['source_label'],
            'decoration_fee_poisha' => $decorationFeePoisha,
            'catering_fee_poisha' => $cateringFeePoisha,
            'extras_fee_poisha' => $extrasFeePoisha,
            'admin_fee_poisha' => $adminFeePoisha,
            'discount_poisha' => $appliedDiscount,
            'grand_total_poisha' => $grandTotalPoisha,
            'grand_total_formatted' => Money::formatBdt($grandTotalPoisha),
            'items' => $items,
            'quote_hash' => $quoteHash,
        ];
    }
}
