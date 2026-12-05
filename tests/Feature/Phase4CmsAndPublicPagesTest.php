<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Phase4CmsAndPublicPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_pages_render_and_cms_header_footer_section_edits_appear_live(): void
    {
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        // Visit core public pages
        $this->get(route('home'))->assertOk();
        $this->get(route('public.venue'))->assertOk();
        $this->get(route('public.packages'))->assertOk();
        $this->get(route('public.gallery'))->assertOk();
        $this->get(route('public.faq'))->assertOk();
        $this->get(route('public.contact'))->assertOk();
        $this->get(route('public.availability'))->assertOk();

        // Admin edits header & footer in Appearance
        $this->actingAs($manager)
            ->put(route('admin.appearance.update'), [
                'branding' => [
                    'site_name' => 'Mystic Falls',
                    'primary_color' => '#14532d',
                    'accent_color' => '#b45309',
                    'surface_color' => '#fafaf8',
                    'heading_font' => 'Playfair Display',
                    'body_font' => 'Plus Jakarta Sans',
                ],
                'header' => [
                    'brand_text' => 'Mystic Falls Gardens',
                    'cta_label' => 'Book Your Date',
                    'cta_href' => '/availability',
                    'nav_links' => [
                        ['label' => 'Home', 'href' => '/'],
                        ['label' => 'Venue', 'href' => '/venue'],
                    ],
                ],
                'footer' => [
                    'tagline' => 'Edited Footer Tagline 2026',
                    'copyright_text' => '© 2026 Mystic Falls Gardens Verified',
                    'contact_phone' => '+8801700999888',
                    'contact_email' => 'concierge@mysticfalls.test',
                    'contact_address' => 'Plot 99, Dhaka',
                ],
            ])
            ->assertSessionHasNoErrors();

        // Admin edits Home hero section and sanitizes rich text block
        $homePage = Page::where('system_key', 'home')->firstOrFail();
        $heroSection = $homePage->sections()->where('block_type', 'hero')->firstOrFail();

        $this->actingAs($manager)
            ->put(route('admin.pages.sections.update', $heroSection->id), [
                'title' => 'Hero Banner',
                'is_visible' => true,
                'content_json' => [
                    'heading' => 'Updated Mystic Falls Live Heading',
                    'subheading' => 'Freshly published from CMS.',
                    'primary_cta_label' => 'Check Availability',
                    'primary_cta_href' => '/availability',
                ],
            ])
            ->assertSessionHasNoErrors();

        // Add rich_text block with script tag to ensure XSS sanitization
        $this->actingAs($manager)
            ->post(route('admin.pages.sections.store', $homePage->id), [
                'block_type' => 'rich_text',
                'title' => 'Safety Check Block',
                'is_visible' => true,
                'content_json' => [
                    'heading' => 'Welcome Note',
                    'body' => '<p>Safe content</p><script>alert("xss")</script>',
                ],
            ])
            ->assertSessionHasNoErrors();

        $added = $homePage->sections()->where('title', 'Safety Check Block')->firstOrFail();
        $this->assertStringNotContainsString('<script>', $added->content_json['body']);
        $this->assertStringContainsString('Safe content', $added->content_json['body']);

        // Verify live public home page props contain updated hero heading, header brand, and footer copyright
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/CmsPage')
                ->where('siteSettings.header.brand_text', 'Mystic Falls Gardens')
                ->where('siteSettings.footer.copyright_text', '© 2026 Mystic Falls Gardens Verified')
                ->where('sections.0.content.heading', 'Updated Mystic Falls Live Heading')
            );
    }

    public function test_media_upload_and_gallery_album_workflow(): void
    {
        Storage::fake('public');
        $manager = User::factory()->create(['role' => User::ROLE_BOOKING_MANAGER, 'is_active' => true]);

        // Valid 1x1 PNG binary (works even without PHP GD extension)
        $pngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        $file = UploadedFile::fake()->createWithContent('grand-hall.png', $pngBytes);

        $this->actingAs($manager)
            ->post(route('admin.media.store'), [
                'upload_kind' => 'file',
                'file' => $file,
                'title' => 'Grand Hall Chandelier',
                'caption' => 'Evening reception lighting',
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('media_items', [
            'title' => 'Grand Hall Chandelier',
            'media_type' => 'image',
        ]);

        // Custom CMS page draft vs published visibility
        $this->actingAs($manager)
            ->post(route('admin.pages.store'), [
                'title' => 'Corporate Summits',
                'slug' => 'corporate-summits',
                'status' => 'draft',
            ])
            ->assertRedirect();

        $this->get('/p/corporate-summits')->assertNotFound();

        $page = Page::where('slug', 'corporate-summits')->firstOrFail();
        $this->actingAs($manager)->get(route('admin.pages.preview', $page->id))->assertOk();
    }
}
