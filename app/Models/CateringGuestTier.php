<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CateringGuestTier extends Model
{
    public const TYPE_MENU = 'menu';
    public const TYPE_ITEM = 'item';

    protected $fillable = [
        'tierable_type',
        'tierable_id',
        'min_guests',
        'max_guests',
        'price_per_person_poisha',
    ];

    protected function casts(): array
    {
        return [
            'min_guests' => 'integer',
            'max_guests' => 'integer',
            'price_per_person_poisha' => 'integer',
        ];
    }
}
