<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PageSection extends Model
{
    public const BLOCK_TYPES = [
        'hero' => 'Hero Banner',
        'rich_text' => 'Rich Text Section',
        'image' => 'Feature Image',
        'video' => 'Venue Video',
        'gallery' => 'Photo & Video Gallery',
        'facilities' => 'Venue Specs & Facilities',
        'packages' => 'Decoration & Catering Packages',
        'cta' => 'Call to Action Banner',
        'faq' => 'FAQ Accordion',
        'contact' => 'Address, Directions & Contact',
        'availability_calendar' => 'Live Availability Calendar',
    ];

    protected $fillable = [
        'page_id',
        'block_type',
        'title',
        'content_json',
        'settings_json',
        'sort_order',
        'is_visible',
    ];

    protected function casts(): array
    {
        return [
            'content_json' => 'array',
            'settings_json' => 'array',
            'sort_order' => 'integer',
            'is_visible' => 'boolean',
        ];
    }

    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class);
    }
}
