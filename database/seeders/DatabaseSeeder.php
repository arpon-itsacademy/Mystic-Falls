<?php

namespace Database\Seeders;

use App\Models\BookingExtra;
use App\Models\CateringCategory;
use App\Models\CateringItem;
use App\Models\CateringMenu;
use App\Models\DecorationPackage;
use App\Models\PricingRule;
use App\Models\SiteSetting;
use App\Models\SlotTemplate;
use App\Models\SmsSetting;
use App\Models\User;
use App\Models\Venue;
use App\Services\AvailabilityService;
use App\Services\CmsContentService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@mysticfalls.local'],
            [
                'name' => 'Mystic Falls Administrator',
                'password' => 'MysticAdmin#2026',
                'role' => User::ROLE_ADMINISTRATOR,
                'is_active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'manager@mysticfalls.local'],
            [
                'name' => 'Mystic Falls Booking Manager',
                'password' => 'MysticManager#2026',
                'role' => User::ROLE_BOOKING_MANAGER,
                'is_active' => true,
            ]
        );

        Venue::current();

        foreach (SiteSetting::defaults() as $key => $value) {
            if (! SiteSetting::query()->where('key', $key)->exists()) {
                SiteSetting::setValue($key, $value, $key);
            }
        }

        CmsContentService::seedDefaultPages();
        SmsSetting::current();

        // Demo Slot Templates & Dated Slots
        if (SlotTemplate::query()->count() === 0) {
            $dayTpl = SlotTemplate::create([
                'name' => 'Daytime Celebration',
                'start_time' => '10:30:00',
                'end_time' => '16:00:00',
                'crosses_midnight' => false,
                'base_fee_poisha' => 6500000, // 65,000 BDT
                'is_active' => true,
                'sort_order' => 1,
            ]);

            $eveningTpl = SlotTemplate::create([
                'name' => 'Grand Evening Gala',
                'start_time' => '18:30:00',
                'end_time' => '00:30:00',
                'crosses_midnight' => true,
                'base_fee_poisha' => 9500000, // 95,000 BDT
                'is_active' => true,
                'sort_order' => 2,
            ]);

            $start = CarbonImmutable::now('Asia/Dhaka')->addDays(2)->toDateString();
            $end = CarbonImmutable::now('Asia/Dhaka')->addDays(21)->toDateString();
            $availability = app(AvailabilityService::class);
            $availability->applyTemplateGeneration($dayTpl, 'range', null, $start, $end);
            $availability->applyTemplateGeneration($eveningTpl, 'range', null, $start, $end);

            // Demo Weekend Month Pricing Override
            $nextMonth = CarbonImmutable::now('Asia/Dhaka')->addDays(15);
            PricingRule::create([
                'name' => 'Peak Season Evening Rate',
                'scope_type' => PricingRule::SCOPE_MONTH,
                'slot_template_id' => $eveningTpl->id,
                'year' => (int) $nextMonth->year,
                'month' => (int) $nextMonth->month,
                'price_poisha' => 10500000, // 105,000 BDT
                'is_active' => true,
            ]);
        }

        // Demo Decoration Packages
        if (DecorationPackage::query()->count() === 0) {
            DecorationPackage::create([
                'name' => 'Emerald Waterfall Classic (Demo)',
                'slug' => 'emerald-waterfall-classic',
                'description' => 'Signature ivory & emerald floral stage backdrop with warm chandelier wash and aisle florals.',
                'included_services' => ['Main Stage Floral Backdrop', 'Couple Seating Lounge', 'Entrance Welcome Arch', 'Ambient Uplighting'],
                'price_poisha' => 3500000,
                'is_published' => true,
                'is_active' => true,
                'sort_order' => 1,
            ]);
            DecorationPackage::create([
                'name' => 'Royal Gold Botanical (Demo)',
                'slug' => 'royal-gold-botanical',
                'description' => 'Grand crystal chandelier framing, fresh orchid table centerpieces, and red-carpet walkway.',
                'included_services' => ['Custom 32ft Stage & Crystal Drops', '40 Fresh Floral Table Centerpieces', 'Photo Booth Corner', 'LED Walkway'],
                'price_poisha' => 6500000,
                'is_published' => true,
                'is_active' => true,
                'sort_order' => 2,
            ]);
        }

        // Demo Catering Categories, Items & Preset Menus
        if (CateringCategory::query()->count() === 0) {
            $mains = CateringCategory::create(['name' => 'Signature Mains', 'slug' => 'signature-mains', 'sort_order' => 1]);
            $sides = CateringCategory::create(['name' => 'Kebabs & Sides', 'slug' => 'kebabs-sides', 'sort_order' => 2]);
            $desserts = CateringCategory::create(['name' => 'Desserts & Drinks', 'slug' => 'desserts-drinks', 'sort_order' => 3]);

            $kacchi = CateringItem::create([
                'catering_category_id' => $mains->id,
                'name' => 'Basmati Mutton Kacchi Biryani',
                'price_per_person_poisha' => 65000,
                'allow_custom_selection' => true,
                'sort_order' => 1,
            ]);
            $roast = CateringItem::create([
                'catering_category_id' => $mains->id,
                'name' => 'Shahi Chicken Roast',
                'price_per_person_poisha' => 22000,
                'allow_custom_selection' => true,
                'sort_order' => 2,
            ]);
            $jali = CateringItem::create([
                'catering_category_id' => $sides->id,
                'name' => 'Beef Jali Kebab',
                'price_per_person_poisha' => 14000,
                'allow_custom_selection' => true,
                'sort_order' => 1,
            ]);
            $borhani = CateringItem::create([
                'catering_category_id' => $desserts->id,
                'name' => 'Mint Borhani & Firni',
                'price_per_person_poisha' => 12000,
                'allow_custom_selection' => true,
                'sort_order' => 1,
            ]);
            $liveGrill = CateringItem::create([
                'catering_category_id' => $sides->id,
                'name' => 'Live Tandoori Platter Station',
                'price_per_person_poisha' => 25000,
                'allow_custom_selection' => true,
                'sort_order' => 2,
            ]);

            $heritage = CateringMenu::create([
                'name' => 'Dhaka Heritage Feast (Demo)',
                'slug' => 'dhaka-heritage-feast',
                'description' => 'Classic celebratory banquet featuring Basmati Kacchi, Shahi Roast, Jali Kebab, and Borhani & Firni.',
                'base_price_per_person_poisha' => 105000,
                'is_published' => true,
                'is_active' => true,
                'sort_order' => 1,
            ]);

            $heritage->guestTiers()->createMany([
                ['tierable_type' => 'menu', 'min_guests' => 100, 'max_guests' => 250, 'price_per_person_poisha' => 105000],
                ['tierable_type' => 'menu', 'min_guests' => 251, 'max_guests' => 600, 'price_per_person_poisha' => 95000],
            ]);

            $heritage->menuItems()->createMany([
                ['catering_item_id' => $kacchi->id, 'inclusion_type' => 'included', 'sort_order' => 1],
                ['catering_item_id' => $roast->id, 'inclusion_type' => 'included', 'sort_order' => 2],
                ['catering_item_id' => $jali->id, 'inclusion_type' => 'included', 'sort_order' => 3],
                ['catering_item_id' => $borhani->id, 'inclusion_type' => 'included', 'sort_order' => 4],
                ['catering_item_id' => $liveGrill->id, 'inclusion_type' => 'addon', 'addon_price_per_person_poisha' => 22000, 'sort_order' => 5],
            ]);

            BookingExtra::create([
                'name' => 'Concert Sound & Stage Lighting Rig',
                'pricing_type' => BookingExtra::PRICING_FIXED,
                'amount_poisha' => 1500000,
                'is_optional' => true,
                'is_discount' => false,
                'is_active' => true,
            ]);
        }
    }
}
