<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MediaItem;
use App\Models\SiteSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AppearanceController extends Controller
{
    public function edit(): Response
    {
        $settings = SiteSetting::resolved();
        $media = MediaItem::query()
            ->where('media_type', 'image')
            ->orderByDesc('id')
            ->limit(100)
            ->get(['id', 'title', 'path', 'external_url']);

        return Inertia::render('Admin/Appearance/Edit', [
            'branding' => $settings['branding'],
            'header' => $settings['header'],
            'footer' => $settings['footer'],
            'mediaOptions' => $media,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'branding.site_name' => ['required', 'string', 'max:120'],
            'branding.primary_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'branding.accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'branding.surface_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'branding.heading_font' => ['required', 'string', 'max:80'],
            'branding.body_font' => ['required', 'string', 'max:80'],
            'branding.logo_media_id' => ['nullable', 'integer', 'exists:media_items,id'],
            'branding.favicon_media_id' => ['nullable', 'integer', 'exists:media_items,id'],

            'header.brand_text' => ['required', 'string', 'max:120'],
            'header.logo_media_id' => ['nullable', 'integer', 'exists:media_items,id'],
            'header.cta_label' => ['required', 'string', 'max:60'],
            'header.cta_href' => ['required', 'string', 'max:255'],
            'header.nav_links' => ['required', 'array', 'min:1'],
            'header.nav_links.*.label' => ['required', 'string', 'max:60'],
            'header.nav_links.*.href' => ['required', 'string', 'max:255'],

            'footer.tagline' => ['nullable', 'string', 'max:500'],
            'footer.copyright_text' => ['required', 'string', 'max:255'],
            'footer.contact_phone' => ['nullable', 'string', 'max:40'],
            'footer.contact_email' => ['nullable', 'email', 'max:255'],
            'footer.contact_address' => ['nullable', 'string', 'max:500'],
            'footer.columns' => ['nullable', 'array'],
            'footer.columns.*.title' => ['required', 'string', 'max:80'],
            'footer.columns.*.links' => ['nullable', 'array'],
            'footer.columns.*.links.*.label' => ['required', 'string', 'max:80'],
            'footer.columns.*.links.*.href' => ['required', 'string', 'max:255'],
            'footer.social_links' => ['nullable', 'array'],
            'footer.social_links.*.label' => ['required', 'string', 'max:60'],
            'footer.social_links.*.href' => ['required', 'url', 'max:500'],
        ]);

        $branding = $validated['branding'];
        $header = $validated['header'];

        if (! empty($branding['logo_media_id'])) {
            $branding['logo_url'] = MediaItem::find($branding['logo_media_id'])?->url;
        } else {
            $branding['logo_url'] = null;
        }
        if (! empty($branding['favicon_media_id'])) {
            $branding['favicon_url'] = MediaItem::find($branding['favicon_media_id'])?->url;
        } else {
            $branding['favicon_url'] = null;
        }

        if (! empty($header['logo_media_id'])) {
            $header['logo_url'] = MediaItem::find($header['logo_media_id'])?->url;
        } else {
            $header['logo_url'] = null;
        }

        SiteSetting::setValue('branding', $branding, 'branding');
        SiteSetting::setValue('header', $header, 'header');
        SiteSetting::setValue('footer', $validated['footer'], 'footer');

        return back()->with('success', 'Appearance, header, and footer updated.');
    }
}
