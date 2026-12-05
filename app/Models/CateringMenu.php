<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CateringMenu extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'base_price_per_person_poisha',
        'is_published',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'base_price_per_person_poisha' => 'integer',
            'is_published' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function menuItems(): HasMany
    {
        return $this->hasMany(CateringMenuItem::class)->orderBy('sort_order');
    }

    public function guestTiers(): HasMany
    {
        return $this->hasMany(CateringGuestTier::class, 'tierable_id')
            ->where('tierable_type', CateringGuestTier::TYPE_MENU)
            ->orderBy('min_guests');
    }
}
