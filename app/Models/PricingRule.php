<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PricingRule extends Model
{
    public const SCOPE_EXACT_DATE = 'exact_date';
    public const SCOPE_DATE_RANGE = 'date_range';
    public const SCOPE_MONTH = 'month';

    public const SCOPES = [
        self::SCOPE_EXACT_DATE => 'Exact Date',
        self::SCOPE_DATE_RANGE => 'Date Range',
        self::SCOPE_MONTH => 'Month & Year',
    ];

    protected $fillable = [
        'name',
        'scope_type',
        'slot_template_id',
        'exact_date',
        'start_date',
        'end_date',
        'year',
        'month',
        'price_poisha',
        'is_active',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'exact_date' => 'date:Y-m-d',
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'year' => 'integer',
            'month' => 'integer',
            'price_poisha' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function slotTemplate(): BelongsTo
    {
        return $this->belongsTo(SlotTemplate::class, 'slot_template_id');
    }
}
