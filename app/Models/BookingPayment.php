<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BookingPayment extends Model
{
    public const TYPE_PAYMENT = 'payment';
    public const TYPE_REFUND = 'refund';

    public const METHODS = [
        'cash' => 'Cash',
        'bank_transfer' => 'Bank Transfer',
        'bkash_manual' => 'bKash (Manual)',
        'nagad_manual' => 'Nagad (Manual)',
        'cheque' => 'Cheque',
        'other' => 'Other',
    ];

    protected $fillable = [
        'booking_id',
        'payment_type',
        'amount_poisha',
        'payment_method',
        'reference',
        'notes',
        'paid_at',
        'recorded_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'amount_poisha' => 'integer',
            'paid_at' => 'immutable_datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by_user_id');
    }
}
