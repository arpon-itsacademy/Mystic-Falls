<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VenueSlot extends Model
{
    public const STATUS_AVAILABLE = 'available';
    public const STATUS_BLOCKED = 'blocked';
    public const STATUS_BOOKED_OFFLINE = 'booked_offline';

    public const STATUSES = [
        self::STATUS_AVAILABLE => 'Available',
        self::STATUS_BLOCKED => 'Blocked',
        self::STATUS_BOOKED_OFFLINE => 'Booked Offline',
    ];

    protected $fillable = [
        'slot_template_id',
        'slot_date',
        'name',
        'start_at',
        'end_at',
        'base_fee_poisha',
        'status',
        'block_reason',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'slot_date' => 'date:Y-m-d',
            'start_at' => 'immutable_datetime',
            'end_at' => 'immutable_datetime',
            'base_fee_poisha' => 'integer',
        ];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(SlotTemplate::class, 'slot_template_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'venue_slot_id');
    }
}
