<?php

namespace App\Services;

use App\Models\CateringCategory;
use App\Models\CateringMenu;
use App\Models\DecorationPackage;
use App\Models\GalleryAlbum;
use App\Models\MediaItem;
use App\Models\Page;
use App\Models\PageSection;
use App\Models\Venue;
use App\Support\Money;
use Carbon\CarbonImmutable;

class CmsContentService
{
    public function __construct(
        private readonly AvailabilityService $availabilityService
    ) {
    }

    /**
     * Resolve page sections together with live media, albums, facilities, packages, and availability data.
     */
    public function buildPageProps(Page $page): array
    {
        $page->load(['sections' => fn ($q) => $q->orderBy('sort_order')->orderBy('id')]);

        $sections = $page->sections->where('is_visible', true)->values();
        $mediaIds = collect();

        foreach ($sections as $section) {
            $c = $section->content_json ?? [];
            if (! empty($c['media_id'])) {
                $mediaIds->push((int) $c['media_id']);
            }
            if (! empty($c['background_media_id'])) {
                $mediaIds->push((int) $c['background_media_id']);
            }
            if (! empty($c['poster_media_id'])) {
                $mediaIds->push((int) $c['poster_media_id']);
            }
        }

        $mediaMap = $mediaIds->isNotEmpty()
            ? MediaItem::query()->whereIn('id', $mediaIds->unique())->get()->keyBy('id')
            : collect();

        $albums = GalleryAlbum::query()
            ->where('is_published', true)
            ->with(['coverMedia', 'items.mediaItem'])
            ->orderBy('sort_order')
            ->get()
            ->map(fn (GalleryAlbum $album) => [
                'id' => $album->id,
                'title' => $album->title,
                'slug' => $album->slug,
                'description' => $album->description,
                'cover_url' => $album->coverMedia?->url,
                'items' => $album->items->map(fn ($gi) => [
                    'id' => $gi->id,
                    'media_id' => $gi->media_item_id,
                    'title' => $gi->mediaItem?->title,
                    'media_type' => $gi->mediaItem?->media_type,
                    'url' => $gi->mediaItem?->url,
                    'alt_text' => $gi->mediaItem?->alt_text,
                    'caption' => $gi->caption_override ?: $gi->mediaItem?->caption,
                ])->values(),
            ]);

        $venue = Venue::current();

        $decorationPackages = DecorationPackage::query()
            ->where('is_active', true)
            ->where('is_published', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (DecorationPackage $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'description' => $p->description,
                'included_services' => $p->included_services ?? [],
                'price_formatted' => Money::formatBdt($p->price_poisha),
                'image_url' => $p->primary_media_id ? MediaItem::find($p->primary_media_id)?->url : null,
            ]);

        $cateringMenus = CateringMenu::query()
            ->with(['guestTiers', 'menuItems.item:id,name'])
            ->where('is_active', true)
            ->where('is_published', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (CateringMenu $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'description' => $m->description,
                'base_price_formatted' => Money::formatBdt($m->base_price_per_person_poisha),
                'tiers' => $m->guestTiers->map(fn ($t) => [
                    'min_guests' => $t->min_guests,
                    'max_guests' => $t->max_guests,
                    'price_formatted' => Money::formatBdt($t->price_per_person_poisha),
                ])->values(),
                'included_items' => $m->menuItems
                    ->where('inclusion_type', 'included')
                    ->map(fn ($mi) => $mi->item?->name)
                    ->filter()
                    ->values(),
            ]);

        $cateringCategories = CateringCategory::query()
            ->where('is_active', true)
            ->with(['items' => fn ($q) => $q->where('is_active', true)->where('allow_custom_selection', true)->orderBy('sort_order')])
            ->orderBy('sort_order')
            ->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'items' => $c->items->map(fn ($item) => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'price_formatted' => Money::formatBdt($item->price_per_person_poisha),
                ])->values(),
            ]);

        $today = CarbonImmutable::now('Asia/Dhaka')->toDateString();
        $in30Days = CarbonImmutable::now('Asia/Dhaka')->addDays(30)->toDateString();
        $upcomingSlots = $this->availabilityService
            ->getCalendarSlots($today, $in30Days, null, null, true)
            ->take(12)
            ->values();

        $resolvedSections = $sections->map(function (PageSection $section) use ($mediaMap) {
            $content = $section->content_json ?? [];
            if (! empty($content['media_id']) && $mediaMap->has((int) $content['media_id'])) {
                $content['media_url'] = $mediaMap->get((int) $content['media_id'])->url;
                $content['media_type'] = $mediaMap->get((int) $content['media_id'])->media_type;
            }
            if (! empty($content['background_media_id']) && $mediaMap->has((int) $content['background_media_id'])) {
                $content['background_url'] = $mediaMap->get((int) $content['background_media_id'])->url;
            }
            if (! empty($content['poster_media_id']) && $mediaMap->has((int) $content['poster_media_id'])) {
                $content['poster_url'] = $mediaMap->get((int) $content['poster_media_id'])->url;
            }

            return [
                'id' => $section->id,
                'block_type' => $section->block_type,
                'title' => $section->title,
                'content' => $content,
                'settings' => $section->settings_json ?? [],
            ];
        })->values();

        return [
            'page' => [
                'id' => $page->id,
                'title' => $page->title,
                'slug' => $page->slug,
                'meta_title' => $page->meta_title ?: $page->title,
                'meta_description' => $page->meta_description,
                'status' => $page->status,
            ],
            'sections' => $resolvedSections,
            'venue' => $venue,
            'albums' => $albums,
            'decorationPackages' => $decorationPackages,
            'cateringMenus' => $cateringMenus,
            'cateringCategories' => $cateringCategories,
            'upcomingSlots' => $upcomingSlots,
        ];
    }

    public static function seedDefaultPages(): void
    {
        $definitions = [
            [
                'system_key' => 'home',
                'title' => 'Home',
                'slug' => 'home',
                'sort_order' => 1,
                'meta_title' => 'Mystic Falls — Serene Riverside Event Venue & Community Center',
                'meta_description' => 'Host unforgettable weddings, receptions, and community gatherings at Mystic Falls in Dhaka.',
                'sections' => [
                    [
                        'block_type' => 'hero',
                        'title' => 'Hero Banner',
                        'content_json' => [
                            'eyebrow' => 'Demo Content • Riverside Community Center in Dhaka',
                            'heading' => 'Gather Beside the Waters of Mystic Falls',
                            'subheading' => 'A column-free 12,500 sq ft grand hall framed by cascading water gardens, curated dining, and serene hospitality.',
                            'primary_cta_label' => 'Check Availability',
                            'primary_cta_href' => '/availability',
                            'secondary_cta_label' => 'Explore Venue Details',
                            'secondary_cta_href' => '/venue',
                        ],
                    ],
                    [
                        'block_type' => 'facilities',
                        'title' => 'Venue Specifications & Facilities',
                        'content_json' => [
                            'heading' => 'Designed for Effortless Celebrations',
                            'intro' => 'Every square foot is planned for comfort, acoustics, and seamless guest flow.',
                        ],
                    ],
                    [
                        'block_type' => 'availability_calendar',
                        'title' => 'Upcoming Availability',
                        'content_json' => [
                            'heading' => 'Upcoming Open Dates & Slots',
                            'intro' => 'Browse live availability in Asia/Dhaka time or open the full calendar to build your quote.',
                        ],
                    ],
                    [
                        'block_type' => 'packages',
                        'title' => 'Featured Packages & Catering',
                        'content_json' => [
                            'heading' => 'Decoration & Culinary Experiences',
                            'intro' => 'Choose our signature in-house themes and menus, or bring your preferred partners.',
                        ],
                    ],
                    [
                        'block_type' => 'cta',
                        'title' => 'Reserve CTA',
                        'content_json' => [
                            'heading' => 'Ready to Reserve Your Date?',
                            'description' => 'Build an itemized quote in BDT in under two minutes with instant slot hold protection.',
                            'button_label' => 'Check Availability Now',
                            'button_href' => '/availability',
                        ],
                    ],
                ],
            ],
            [
                'system_key' => 'venue',
                'title' => 'Venue Details',
                'slug' => 'venue',
                'sort_order' => 2,
                'meta_title' => 'Venue Details & Specifications',
                'meta_description' => 'Explore floor area, seating capacity, dining tables, parking, suites, and venue facilities at Mystic Falls.',
                'sections' => [
                    [
                        'block_type' => 'facilities',
                        'title' => 'Venue Specifications',
                        'content_json' => [
                            'heading' => 'Mystic Falls Architectural Hall & Grounds',
                            'intro' => 'Full technical specifications, dining layout capacity, and guest amenities.',
                        ],
                    ],
                    [
                        'block_type' => 'rich_text',
                        'title' => 'Venue Overview',
                        'content_json' => [
                            'heading' => 'Tailored Floor Plans & Acoustic Comfort',
                            'body' => '<p><strong>Demo Content:</strong> Our main hall adapts smoothly from 450-guest formal seated banquets to 650-guest standing receptions, corporate town halls, and family milads. Dedicated service corridors keep catering operations discreet and quiet.</p>',
                        ],
                    ],
                    [
                        'block_type' => 'contact',
                        'title' => 'Location & Directions',
                        'content_json' => [
                            'heading' => 'Address & Arrival Directions',
                            'intro' => 'Visit Mystic Falls for a private venue walkthrough.',
                        ],
                    ],
                ],
            ],
            [
                'system_key' => 'packages',
                'title' => 'Packages',
                'slug' => 'packages',
                'sort_order' => 3,
                'meta_title' => 'Decoration & Catering Packages',
                'meta_description' => 'Browse Mystic Falls decoration themes, preset catering menus, and custom dining selections.',
                'sections' => [
                    [
                        'block_type' => 'packages',
                        'title' => 'Decoration & Catering',
                        'content_json' => [
                            'heading' => 'Decoration Themes & Catering Menus',
                            'intro' => 'Transparent BDT pricing with guest-count tiers and customizable add-ons.',
                        ],
                    ],
                    [
                        'block_type' => 'cta',
                        'title' => 'Quote CTA',
                        'content_json' => [
                            'heading' => 'Calculate Your Exact Event Quote',
                            'description' => 'Pick a date and combine any package or custom menu for an instant itemized total.',
                            'button_label' => 'Check Availability',
                            'button_href' => '/availability',
                        ],
                    ],
                ],
            ],
            [
                'system_key' => 'gallery',
                'title' => 'Gallery',
                'slug' => 'gallery',
                'sort_order' => 4,
                'meta_title' => 'Photo & Video Gallery',
                'meta_description' => 'Explore curated photo albums and venue walkthrough videos from Mystic Falls.',
                'sections' => [
                    [
                        'block_type' => 'gallery',
                        'title' => 'Venue Albums & Videos',
                        'content_json' => [
                            'heading' => 'Mystic Falls Gallery',
                            'intro' => 'Photo albums, stage setups, and venue tour videos.',
                        ],
                    ],
                ],
            ],
            [
                'system_key' => 'faq',
                'title' => 'FAQ',
                'slug' => 'faq',
                'sort_order' => 5,
                'meta_title' => 'Frequently Asked Questions',
                'meta_description' => 'Answers on booking holds, external caterers, capacity, parking, and payment at Mystic Falls.',
                'sections' => [
                    [
                        'block_type' => 'faq',
                        'title' => 'Booking & Venue FAQ',
                        'content_json' => [
                            'heading' => 'Frequently Asked Questions',
                            'items' => [
                                [
                                    'question' => 'How does the temporary booking hold work?',
                                    'answer' => 'When you submit a booking request online, your selected slot is held exclusively for a limited review window (60 minutes by default) so nobody else can double-book it while our team confirms your reservation.',
                                ],
                                [
                                    'question' => 'Can we bring our own decorator or caterer?',
                                    'answer' => 'Yes. During step-by-step booking you can choose your own decoration or catering at no package fee, or select from Mystic Falls curated packages and menus.',
                                ],
                                [
                                    'question' => 'Do you support late-night events ending after midnight?',
                                    'answer' => 'Yes. Our evening and night slots support schedules ending past midnight, with automatic overlap checking across adjacent dates.',
                                ],
                                [
                                    'question' => 'How are payments handled?',
                                    'answer' => 'Once your request is reviewed, payments are recorded manually at our venue office or via verified bank/mobile transfer references.',
                                ],
                            ],
                        ],
                    ],
                ],
            ],
            [
                'system_key' => 'contact',
                'title' => 'Contact',
                'slug' => 'contact',
                'sort_order' => 6,
                'meta_title' => 'Contact & Directions',
                'meta_description' => 'Reach the Mystic Falls events concierge, get directions, or schedule a venue tour.',
                'sections' => [
                    [
                        'block_type' => 'contact',
                        'title' => 'Contact Details',
                        'content_json' => [
                            'heading' => 'Get in Touch With Mystic Falls',
                            'intro' => 'Our venue coordinators are ready to help you plan your event.',
                        ],
                    ],
                    [
                        'block_type' => 'cta',
                        'title' => 'Book CTA',
                        'content_json' => [
                            'heading' => 'Ready to Check Open Dates?',
                            'description' => 'View real-time venue slot availability and request a booking online.',
                            'button_label' => 'Check Availability',
                            'button_href' => '/availability',
                        ],
                    ],
                ],
            ],
        ];

        foreach ($definitions as $def) {
            $page = Page::query()->where('system_key', $def['system_key'])->first();
            if ($page) {
                continue;
            }

            $page = Page::create([
                'title' => $def['title'],
                'slug' => $def['slug'],
                'page_type' => 'system',
                'system_key' => $def['system_key'],
                'meta_title' => $def['meta_title'],
                'meta_description' => $def['meta_description'],
                'status' => Page::STATUS_PUBLISHED,
                'sort_order' => $def['sort_order'],
                'published_at' => now(),
            ]);

            foreach ($def['sections'] as $idx => $sec) {
                $page->sections()->create([
                    'block_type' => $sec['block_type'],
                    'title' => $sec['title'],
                    'content_json' => $sec['content_json'],
                    'settings_json' => [],
                    'sort_order' => $idx + 1,
                    'is_visible' => true,
                ]);
            }
        }
    }
}
