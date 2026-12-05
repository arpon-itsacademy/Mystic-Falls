<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CateringMenuItem extends Model
{
    public const INCLUSION_INCLUDED = 'included';
    public const INCLUSION_ADDON = 'addon';

    protected $fillable = [
        'catering_menu_id',
        'catering_item_id',
        'inclusion_type',
        'addon_price_per_person_poisha',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'addon_price_per_person_poisha' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    public function menu(): BelongsTo
    {
        return $this->belongsTo(CateringMenu::class, 'catering_menu_id');
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(CateringItem::class, 'catering_item_id');
    }
}
