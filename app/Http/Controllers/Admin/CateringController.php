<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BookingExtra;
use App\Models\CateringCategory;
use App\Models\CateringGuestTier;
use App\Models\CateringItem;
use App\Models\CateringMenu;
use App\Models\CateringMenuItem;
use App\Services\QuoteService;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CateringController extends Controller
{
    public function index(): Response
    {
        $categories = CateringCategory::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $items = CateringItem::query()
            ->with(['category:id,name', 'guestTiers'])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (CateringItem $item) => [
                'id' => $item->id,
                'catering_category_id' => $item->catering_category_id,
                'category_name' => $item->category?->name,
                'name' => $item->name,
                'description' => $item->description,
                'price_per_person_poisha' => $item->price_per_person_poisha,
                'price_per_person_bdt' => Money::poishaToBdtInput($item->price_per_person_poisha),
                'price_formatted' => Money::formatBdt($item->price_per_person_poisha),
                'allow_custom_selection' => $item->allow_custom_selection,
                'is_active' => $item->is_active,
                'sort_order' => $item->sort_order,
                'tiers' => $item->guestTiers->map(fn (CateringGuestTier $t) => [
                    'id' => $t->id,
                    'min_guests' => $t->min_guests,
                    'max_guests' => $t->max_guests,
                    'price_per_person_poisha' => $t->price_per_person_poisha,
                    'price_per_person_bdt' => Money::poishaToBdtInput($t->price_per_person_poisha),
                ])->values(),
            ]);

        $menus = CateringMenu::query()
            ->with(['guestTiers', 'menuItems.item:id,name,price_per_person_poisha'])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (CateringMenu $menu) => [
                'id' => $menu->id,
                'name' => $menu->name,
                'slug' => $menu->slug,
                'description' => $menu->description,
                'base_price_per_person_poisha' => $menu->base_price_per_person_poisha,
                'base_price_per_person_bdt' => Money::poishaToBdtInput($menu->base_price_per_person_poisha),
                'base_price_formatted' => Money::formatBdt($menu->base_price_per_person_poisha),
                'is_published' => $menu->is_published,
                'is_active' => $menu->is_active,
                'sort_order' => $menu->sort_order,
                'tiers' => $menu->guestTiers->map(fn (CateringGuestTier $t) => [
                    'id' => $t->id,
                    'min_guests' => $t->min_guests,
                    'max_guests' => $t->max_guests,
                    'price_per_person_poisha' => $t->price_per_person_poisha,
                    'price_per_person_bdt' => Money::poishaToBdtInput($t->price_per_person_poisha),
                ])->values(),
                'menu_items' => $menu->menuItems->map(fn (CateringMenuItem $mi) => [
                    'catering_item_id' => $mi->catering_item_id,
                    'item_name' => $mi->item?->name,
                    'inclusion_type' => $mi->inclusion_type,
                    'addon_price_per_person_bdt' => $mi->addon_price_per_person_poisha !== null
                        ? Money::poishaToBdtInput($mi->addon_price_per_person_poisha)
                        : '',
                ])->values(),
            ]);

        $extras = BookingExtra::query()
            ->orderBy('sort_order')
            ->get()
            ->map(fn (BookingExtra $e) => [
                'id' => $e->id,
                'name' => $e->name,
                'description' => $e->description,
                'pricing_type' => $e->pricing_type,
                'amount_poisha' => $e->amount_poisha,
                'amount_bdt' => Money::poishaToBdtInput($e->amount_poisha),
                'percentage_bps' => $e->percentage_bps,
                'is_optional' => $e->is_optional,
                'is_discount' => $e->is_discount,
                'is_active' => $e->is_active,
                'sort_order' => $e->sort_order,
            ]);

        return Inertia::render('Admin/Catering/Index', [
            'categories' => $categories,
            'items' => $items,
            'menus' => $menus,
            'extras' => $extras,
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:400'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        CateringCategory::create([
            'name' => $validated['name'],
            'slug' => $this->uniqueCategorySlug($validated['name']),
            'description' => $validated['description'] ?? null,
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Catering category created.');
    }

    public function updateCategory(Request $request, CateringCategory $cateringCategory): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:400'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $cateringCategory->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Catering category updated.');
    }

    public function destroyCategory(CateringCategory $cateringCategory): RedirectResponse
    {
        $cateringCategory->delete();

        return back()->with('success', 'Catering category deleted.');
    }

    public function storeItem(Request $request): RedirectResponse
    {
        $validated = $this->validateItem($request);
        if ($err = QuoteService::validateTierBoundaries($validated['tiers'] ?? [])) {
            return back()->withErrors(['tiers' => $err]);
        }

        DB::transaction(function () use ($validated) {
            $item = CateringItem::create([
                'catering_category_id' => (int) $validated['catering_category_id'],
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'price_per_person_poisha' => Money::bdtToPoisha($validated['price_per_person_bdt']),
                'allow_custom_selection' => (bool) ($validated['allow_custom_selection'] ?? true),
                'is_active' => (bool) ($validated['is_active'] ?? true),
                'sort_order' => (int) ($validated['sort_order'] ?? 0),
            ]);

            $this->syncTiers(CateringGuestTier::TYPE_ITEM, $item->id, $validated['tiers'] ?? []);
        });

        return back()->with('success', 'Catering item created.');
    }

    public function updateItem(Request $request, CateringItem $cateringItem): RedirectResponse
    {
        $validated = $this->validateItem($request);
        if ($err = QuoteService::validateTierBoundaries($validated['tiers'] ?? [])) {
            return back()->withErrors(['tiers' => $err]);
        }

        DB::transaction(function () use ($cateringItem, $validated) {
            $cateringItem->update([
                'catering_category_id' => (int) $validated['catering_category_id'],
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'price_per_person_poisha' => Money::bdtToPoisha($validated['price_per_person_bdt']),
                'allow_custom_selection' => (bool) ($validated['allow_custom_selection'] ?? true),
                'is_active' => (bool) ($validated['is_active'] ?? true),
                'sort_order' => (int) ($validated['sort_order'] ?? 0),
            ]);

            $this->syncTiers(CateringGuestTier::TYPE_ITEM, $cateringItem->id, $validated['tiers'] ?? []);
        });

        return back()->with('success', 'Catering item updated.');
    }

    public function destroyItem(CateringItem $cateringItem): RedirectResponse
    {
        DB::transaction(function () use ($cateringItem) {
            CateringGuestTier::query()
                ->where('tierable_type', CateringGuestTier::TYPE_ITEM)
                ->where('tierable_id', $cateringItem->id)
                ->delete();
            $cateringItem->delete();
        });

        return back()->with('success', 'Catering item deleted.');
    }

    public function storeMenu(Request $request): RedirectResponse
    {
        $validated = $this->validateMenu($request);
        if ($err = QuoteService::validateTierBoundaries($validated['tiers'] ?? [])) {
            return back()->withErrors(['tiers' => $err]);
        }

        DB::transaction(function () use ($validated) {
            $menu = CateringMenu::create([
                'name' => $validated['name'],
                'slug' => $this->uniqueMenuSlug($validated['name']),
                'description' => $validated['description'] ?? null,
                'base_price_per_person_poisha' => Money::bdtToPoisha($validated['base_price_per_person_bdt']),
                'is_published' => (bool) ($validated['is_published'] ?? true),
                'is_active' => (bool) ($validated['is_active'] ?? true),
                'sort_order' => (int) ($validated['sort_order'] ?? 0),
            ]);

            $this->syncMenuItems($menu, $validated['menu_items'] ?? []);
            $this->syncTiers(CateringGuestTier::TYPE_MENU, $menu->id, $validated['tiers'] ?? []);
        });

        return back()->with('success', 'Preset catering menu created.');
    }

    public function updateMenu(Request $request, CateringMenu $cateringMenu): RedirectResponse
    {
        $validated = $this->validateMenu($request);
        if ($err = QuoteService::validateTierBoundaries($validated['tiers'] ?? [])) {
            return back()->withErrors(['tiers' => $err]);
        }

        DB::transaction(function () use ($cateringMenu, $validated) {
            $cateringMenu->update([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'base_price_per_person_poisha' => Money::bdtToPoisha($validated['base_price_per_person_bdt']),
                'is_published' => (bool) ($validated['is_published'] ?? true),
                'is_active' => (bool) ($validated['is_active'] ?? true),
                'sort_order' => (int) ($validated['sort_order'] ?? 0),
            ]);

            $this->syncMenuItems($cateringMenu, $validated['menu_items'] ?? []);
            $this->syncTiers(CateringGuestTier::TYPE_MENU, $cateringMenu->id, $validated['tiers'] ?? []);
        });

        return back()->with('success', 'Preset catering menu updated.');
    }

    public function destroyMenu(CateringMenu $cateringMenu): RedirectResponse
    {
        DB::transaction(function () use ($cateringMenu) {
            CateringGuestTier::query()
                ->where('tierable_type', CateringGuestTier::TYPE_MENU)
                ->where('tierable_id', $cateringMenu->id)
                ->delete();
            $cateringMenu->delete();
        });

        return back()->with('success', 'Preset catering menu deleted.');
    }

    public function storeExtra(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:400'],
            'pricing_type' => ['required', Rule::in([BookingExtra::PRICING_FIXED, BookingExtra::PRICING_PER_GUEST, BookingExtra::PRICING_PERCENTAGE])],
            'amount_bdt' => ['nullable', 'numeric', 'min:0'],
            'percentage_bps' => ['nullable', 'integer', 'min:0', 'max:10000'],
            'is_optional' => ['boolean'],
            'is_discount' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        BookingExtra::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'pricing_type' => $validated['pricing_type'],
            'amount_poisha' => Money::bdtToPoisha($validated['amount_bdt'] ?? 0),
            'percentage_bps' => (int) ($validated['percentage_bps'] ?? 0),
            'is_optional' => (bool) ($validated['is_optional'] ?? true),
            'is_discount' => (bool) ($validated['is_discount'] ?? false),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Booking extra / adjustment saved.');
    }

    public function destroyExtra(BookingExtra $bookingExtra): RedirectResponse
    {
        $bookingExtra->delete();

        return back()->with('success', 'Booking extra removed.');
    }

    private function validateItem(Request $request): array
    {
        return $request->validate([
            'catering_category_id' => ['required', 'integer', 'exists:catering_categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
            'price_per_person_bdt' => ['required', 'numeric', 'min:0'],
            'allow_custom_selection' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'tiers' => ['nullable', 'array'],
            'tiers.*.min_guests' => ['required', 'integer', 'min:1'],
            'tiers.*.max_guests' => ['nullable', 'integer', 'min:1'],
            'tiers.*.price_per_person_bdt' => ['required', 'numeric', 'min:0'],
        ]);
    }

    private function validateMenu(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'base_price_per_person_bdt' => ['required', 'numeric', 'min:0'],
            'is_published' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'tiers' => ['nullable', 'array'],
            'tiers.*.min_guests' => ['required', 'integer', 'min:1'],
            'tiers.*.max_guests' => ['nullable', 'integer', 'min:1'],
            'tiers.*.price_per_person_bdt' => ['required', 'numeric', 'min:0'],
            'menu_items' => ['nullable', 'array'],
            'menu_items.*.catering_item_id' => ['required', 'integer', 'exists:catering_items,id'],
            'menu_items.*.inclusion_type' => ['required', Rule::in([CateringMenuItem::INCLUSION_INCLUDED, CateringMenuItem::INCLUSION_ADDON])],
            'menu_items.*.addon_price_per_person_bdt' => ['nullable', 'numeric', 'min:0'],
        ]);
    }

    private function syncMenuItems(CateringMenu $menu, array $rows): void
    {
        $menu->menuItems()->delete();
        $seen = [];
        $order = 0;

        foreach ($rows as $row) {
            $itemId = (int) $row['catering_item_id'];
            if (isset($seen[$itemId])) {
                continue;
            }
            $seen[$itemId] = true;

            $isAddon = $row['inclusion_type'] === CateringMenuItem::INCLUSION_ADDON;
            $addonPrice = $isAddon && isset($row['addon_price_per_person_bdt']) && $row['addon_price_per_person_bdt'] !== ''
                ? Money::bdtToPoisha($row['addon_price_per_person_bdt'])
                : null;

            $menu->menuItems()->create([
                'catering_item_id' => $itemId,
                'inclusion_type' => $row['inclusion_type'],
                'addon_price_per_person_poisha' => $addonPrice,
                'sort_order' => $order++,
            ]);
        }
    }

    private function syncTiers(string $type, int $id, array $tiers): void
    {
        CateringGuestTier::query()
            ->where('tierable_type', $type)
            ->where('tierable_id', $id)
            ->delete();

        foreach ($tiers as $tier) {
            CateringGuestTier::create([
                'tierable_type' => $type,
                'tierable_id' => $id,
                'min_guests' => (int) $tier['min_guests'],
                'max_guests' => isset($tier['max_guests']) && $tier['max_guests'] !== '' && $tier['max_guests'] !== null
                    ? (int) $tier['max_guests']
                    : null,
                'price_per_person_poisha' => Money::bdtToPoisha($tier['price_per_person_bdt']),
            ]);
        }
    }

    private function uniqueCategorySlug(string $name): string
    {
        $base = Str::slug($name) ?: 'category';
        $slug = $base;
        $i = 1;
        while (CateringCategory::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }

    private function uniqueMenuSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'menu';
        $slug = $base;
        $i = 1;
        while (CateringMenu::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
