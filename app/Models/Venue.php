<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Venue extends Model
{
    protected $fillable = [
        'name',
        'tagline',
        'description',
        'floor_area_sqft',
        'table_count',
        'seated_capacity',
        'standing_capacity',
        'facilities',
        'address',
        'directions',
        'map_embed_url',
        'phone',
        'email',
        'social_links',
        'is_demo_content',
    ];

    protected function casts(): array
    {
        return [
            'floor_area_sqft' => 'integer',
            'table_count' => 'integer',
            'seated_capacity' => 'integer',
            'standing_capacity' => 'integer',
            'facilities' => 'array',
            'social_links' => 'array',
            'is_demo_content' => 'boolean',
        ];
    }

    public static function current(): self
    {
        return static::query()->first() ?? static::query()->create([
            'name' => 'Mystic Falls',
            'tagline' => 'Demo Content — An Architectural Riverside Venue for Unforgettable Gatherings',
            'description' => 'Demo Content — Mystic Falls blends serene water-garden architecture with a grand column-free celebration hall in Dhaka. Replace this placeholder profile in Settings or Pages before launch.',
            'floor_area_sqft' => 12500,
            'table_count' => 45,
            'seated_capacity' => 450,
            'standing_capacity' => 650,
            'facilities' => [
                ['name' => 'Column-Free Grand Hall', 'description' => '12,500 sq ft climate-controlled hall with 20 ft acoustic ceiling.'],
                ['name' => 'Bridal & VIP Suites', 'description' => 'Two private air-conditioned suites with ensuite restrooms and vanity mirrors.'],
                ['name' => 'Dedicated Catering Kitchen', 'description' => 'Commercial prep & warming kitchen with separate service entrance.'],
                ['name' => 'Valet & Secure Parking', 'description' => 'Dedicated parking for up to 90 vehicles with 24/7 security.'],
                ['name' => 'Full Backup Power', 'description' => 'Dual silent diesel generators ensuring uninterrupted lighting and HVAC.'],
                ['name' => 'Prayer & Wudu Area', 'description' => 'Separate tranquil prayer rooms for men and women.'],
            ],
            'address' => 'Demo Address: Plot 14, Waterfall Avenue, Bashundhara R/A, Dhaka 1229',
            'directions' => 'Demo Directions: Enter via 300 Feet Purbachal Express Highway, take the second left after the lakeside promenade, and continue 400 meters to the Mystic Falls main gate.',
            'map_embed_url' => '',
            'phone' => '+880 1700-000000',
            'email' => 'events@mysticfalls.example.com',
            'social_links' => [
                ['platform' => 'facebook', 'label' => 'Facebook', 'url' => 'https://facebook.com/mysticfallsvenue'],
                ['platform' => 'instagram', 'label' => 'Instagram', 'url' => 'https://instagram.com/mysticfallsvenue'],
                ['platform' => 'youtube', 'label' => 'YouTube', 'url' => 'https://youtube.com/@mysticfallsvenue'],
            ],
            'is_demo_content' => true,
        ]);
    }
}
