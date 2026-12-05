<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BookingExtra extends Model
{
    public const PRICING_FIXED = 'fixed';
    public const PRICING_PER_GUEST = 'per_guest';
    public const PRICING_PERCENTAGE = 'percentage_of_subtotal';

    protected $fillable = [
        'name',
        'description',
        'pricing_type',
        'amount_poisha',
        'percentage_bps',
        'is_optional',
        'is_discount',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'amount_poisha' => 'integer',
            'percentage_bps' => 'integer',
            'is_optional' => 'boolean',
            'is_discount' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
