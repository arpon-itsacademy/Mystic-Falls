<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CateringItem extends Model
{
    protected $fillable = [
        'catering_category_id',
        'name',
        'description',
        'price_per_person_poisha',
        'allow_custom_selection',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price_per_person_poisha' => 'integer',
            'allow_custom_selection' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(CateringCategory::class, 'catering_category_id');
    }

    public function guestTiers(): HasMany
    {
        return $this->hasMany(CateringGuestTier::class, 'tierable_id')
            ->where('tierable_type', CateringGuestTier::TYPE_ITEM)
            ->orderBy('min_guests');
    }
}
