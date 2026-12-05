<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Models\Venue;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function edit(): Response
    {
        $settings = SiteSetting::resolved();
        $venue = Venue::current();

        return Inertia::render('Admin/Settings/Edit', [
            'venue' => $venue,
            'bookingSettings' => [
                'pending_hold_minutes' => (int) ($settings['booking']['pending_hold_minutes'] ?? 60),
                'currency' => $settings['booking']['currency'] ?? 'BDT',
                'timezone' => $settings['booking']['timezone'] ?? 'Asia/Dhaka',
                'admin_fee_label' => $settings['booking']['admin_fee_label'] ?? 'Venue Service Charge',
                'admin_fee_bdt' => Money::poishaToBdtInput((int) ($settings['booking']['admin_fee_poisha'] ?? 0)),
                'default_discount_label' => $settings['booking']['default_discount_label'] ?? 'Seasonal Courtesy Discount',
                'default_discount_bdt' => Money::poishaToBdtInput((int) ($settings['booking']['default_discount_poisha'] ?? 0)),
            ],
            'seoSettings' => $settings['seo'],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'venue.name' => ['required', 'string', 'max:255'],
            'venue.tagline' => ['nullable', 'string', 'max:255'],
            'venue.description' => ['nullable', 'string'],
            'venue.floor_area_sqft' => ['nullable', 'integer', 'min:0'],
            'venue.table_count' => ['nullable', 'integer', 'min:0'],
            'venue.seated_capacity' => ['nullable', 'integer', 'min:0'],
            'venue.standing_capacity' => ['nullable', 'integer', 'min:0'],
            'venue.address' => ['nullable', 'string'],
            'venue.directions' => ['nullable', 'string'],
            'venue.map_embed_url' => ['nullable', 'string', 'max:1000'],
            'venue.phone' => ['nullable', 'string', 'max:40'],
            'venue.email' => ['nullable', 'email', 'max:255'],
            'venue.is_demo_content' => ['boolean'],
            'venue.facilities' => ['nullable', 'array'],
            'venue.facilities.*.name' => ['required', 'string', 'max:120'],
            'venue.facilities.*.description' => ['nullable', 'string', 'max:400'],
            'venue.social_links' => ['nullable', 'array'],
            'venue.social_links.*.platform' => ['required', 'string', 'max:40'],
            'venue.social_links.*.label' => ['required', 'string', 'max:60'],
            'venue.social_links.*.url' => ['required', 'url', 'max:500'],

            'booking.pending_hold_minutes' => ['required', 'integer', 'min:5', 'max:10080'],
            'booking.admin_fee_label' => ['required', 'string', 'max:120'],
            'booking.admin_fee_bdt' => ['required', 'numeric', 'min:0'],
            'booking.default_discount_label' => ['required', 'string', 'max:120'],
            'booking.default_discount_bdt' => ['required', 'numeric', 'min:0'],

            'seo.default_title' => ['required', 'string', 'max:255'],
            'seo.title_suffix' => ['nullable', 'string', 'max:100'],
            'seo.meta_description' => ['nullable', 'string', 'max:500'],
        ]);

        $venue = Venue::current();
        $venue->update($validated['venue']);

        $currentBooking = SiteSetting::resolved()['booking'];
        SiteSetting::setValue('booking', [
            ...$currentBooking,
            'pending_hold_minutes' => (int) $validated['booking']['pending_hold_minutes'],
            'admin_fee_label' => $validated['booking']['admin_fee_label'],
            'admin_fee_poisha' => Money::bdtToPoisha($validated['booking']['admin_fee_bdt']),
            'default_discount_label' => $validated['booking']['default_discount_label'],
            'default_discount_poisha' => Money::bdtToPoisha($validated['booking']['default_discount_bdt']),
        ], 'booking');

        SiteSetting::setValue('seo', $validated['seo'], 'seo');

        return back()->with('success', 'Global site, venue, and booking settings saved.');
    }
}
