<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class SiteSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'group',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $all = static::allCached();

        return $all[$key] ?? $default;
    }

    public static function setValue(string $key, mixed $value, string $group = 'general'): self
    {
        $record = static::updateOrCreate(
            ['key' => $key],
            ['value' => $value, 'group' => $group]
        );

        Cache::forget('site_settings_all');

        return $record;
    }

    public static function allCached(): array
    {
        return Cache::rememberForever('site_settings_all', function () {
            return static::query()
                ->get()
                ->mapWithKeys(fn (self $setting) => [$setting->key => $setting->value])
                ->all();
        });
    }

    public static function defaults(): array
    {
        return [
            'branding' => [
                'site_name' => 'Mystic Falls',
                'primary_color' => '#14532d',
                'accent_color' => '#b45309',
                'surface_color' => '#fafaf8',
                'heading_font' => 'Cormorant Garamond',
                'body_font' => 'Plus Jakarta Sans',
                'logo_media_id' => null,
                'favicon_media_id' => null,
            ],
            'seo' => [
                'default_title' => 'Mystic Falls — Premier Event Venue & Community Center',
                'title_suffix' => ' | Mystic Falls',
                'meta_description' => 'Host weddings, receptions, corporate summits, and family celebrations at Mystic Falls — a serene riverside community center in Dhaka.',
            ],
            'header' => [
                'brand_text' => 'Mystic Falls',
                'logo_media_id' => null,
                'cta_label' => 'Check Availability',
                'cta_href' => '/availability',
                'nav_links' => [
                    ['label' => 'Home', 'href' => '/'],
                    ['label' => 'Venue Details', 'href' => '/venue'],
                    ['label' => 'Availability & Booking', 'href' => '/availability'],
                    ['label' => 'Packages', 'href' => '/packages'],
                    ['label' => 'Gallery', 'href' => '/gallery'],
                    ['label' => 'FAQ', 'href' => '/faq'],
                    ['label' => 'Contact', 'href' => '/contact'],
                ],
            ],
            'footer' => [
                'tagline' => 'A tranquil architectural venue crafted for timeless weddings, community gatherings, and milestone celebrations.',
                'copyright_text' => '© ' . date('Y') . ' Mystic Falls Community Center. All rights reserved.',
                'contact_phone' => '+880 1700-000000',
                'contact_email' => 'events@mysticfalls.example.com',
                'contact_address' => 'Plot 14, Waterfall Avenue, Bashundhara R/A, Dhaka 1229',
                'columns' => [
                    [
                        'title' => 'Explore',
                        'links' => [
                            ['label' => 'Venue Details', 'href' => '/venue'],
                            ['label' => 'Packages & Menus', 'href' => '/packages'],
                            ['label' => 'Photo & Video Gallery', 'href' => '/gallery'],
                            ['label' => 'Frequently Asked Questions', 'href' => '/faq'],
                        ],
                    ],
                    [
                        'title' => 'Reservations',
                        'links' => [
                            ['label' => 'Check Availability', 'href' => '/availability'],
                            ['label' => 'Request a Quote', 'href' => '/availability'],
                            ['label' => 'Contact Concierge', 'href' => '/contact'],
                        ],
                    ],
                ],
                'social_links' => [
                    ['label' => 'Facebook', 'href' => 'https://facebook.com/mysticfallsvenue'],
                    ['label' => 'Instagram', 'href' => 'https://instagram.com/mysticfallsvenue'],
                    ['label' => 'YouTube', 'href' => 'https://youtube.com/@mysticfallsvenue'],
                ],
            ],
            'booking' => [
                'pending_hold_minutes' => 60,
                'currency' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'admin_fee_label' => 'Venue Service Charge',
                'admin_fee_poisha' => 0,
                'default_discount_label' => 'Seasonal Courtesy Discount',
                'default_discount_poisha' => 0,
            ],
        ];
    }

    public static function resolved(): array
    {
        $stored = static::allCached();
        $defaults = static::defaults();

        $merged = [];
        foreach ($defaults as $key => $defaultValue) {
            $val = $stored[$key] ?? [];
            $merged[$key] = is_array($defaultValue) && is_array($val)
                ? array_replace($defaultValue, $val)
                : ($stored[$key] ?? $defaultValue);
        }

        return $merged;
    }
}
