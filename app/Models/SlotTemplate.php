<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SlotTemplate extends Model
{
    protected $fillable = [
        'name',
        'start_time',
        'end_time',
        'crosses_midnight',
        'base_fee_poisha',
        'is_active',
        'sort_order',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'crosses_midnight' => 'boolean',
            'base_fee_poisha' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function venueSlots(): HasMany
    {
        return $this->hasMany(VenueSlot::class);
    }

    public function pricingRules(): HasMany
    {
        return $this->hasMany(PricingRule::class);
    }
}
