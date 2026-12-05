<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DecorationPackage extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'included_services',
        'price_poisha',
        'primary_media_id',
        'gallery_media_ids',
        'is_published',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'included_services' => 'array',
            'price_poisha' => 'integer',
            'gallery_media_ids' => 'array',
            'is_published' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
