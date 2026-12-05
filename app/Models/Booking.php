<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Booking extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_CONFIRMED = 'confirmed';
    public const STATUS_DECLINED = 'declined';
    public const STATUS_CANCELLED = 'cancelled';
    public const STATUS_EXPIRED = 'expired';

    public const STATUSES = [
        self::STATUS_PENDING => 'Pending Review',
        self::STATUS_CONFIRMED => 'Confirmed',
        self::STATUS_DECLINED => 'Declined',
        self::STATUS_CANCELLED => 'Cancelled',
        self::STATUS_EXPIRED => 'Expired',
    ];

    public const PAYMENT_UNPAID = 'unpaid';
    public const PAYMENT_PARTIAL = 'partial';
    public const PAYMENT_PAID = 'paid';
    public const PAYMENT_REFUNDED = 'refunded';

    public const PAYMENT_STATUSES = [
        self::PAYMENT_UNPAID => 'Unpaid',
        self::PAYMENT_PARTIAL => 'Partial',
        self::PAYMENT_PAID => 'Paid',
        self::PAYMENT_REFUNDED => 'Refunded',
    ];

    protected $fillable = [
        'booking_reference',
        'idempotency_key',
        'venue_slot_id',
        'slot_date',
        'slot_name',
        'start_at',
        'end_at',
        'status',
        'hold_expires_at',
        'confirmed_at',
        'declined_at',
        'cancelled_at',
        'expired_at',
        'customer_name',
        'customer_phone_raw',
        'customer_phone_normalized',
        'customer_email',
        'event_type',
        'guest_count',
        'customer_notes',
        'internal_notes',
        'decoration_mode',
        'decoration_package_id',
        'decoration_snapshot',
        'catering_mode',
        'catering_menu_id',
        'catering_snapshot',
        'venue_fee_poisha',
        'venue_fee_source',
        'decoration_fee_poisha',
        'catering_fee_poisha',
        'extras_fee_poisha',
        'admin_fee_poisha',
        'discount_poisha',
        'grand_total_poisha',
        'quote_hash',
        'payment_status',
        'amount_paid_poisha',
        'created_by_user_id',
        'reviewed_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'slot_date' => 'date:Y-m-d',
            'start_at' => 'immutable_datetime',
            'end_at' => 'immutable_datetime',
            'hold_expires_at' => 'immutable_datetime',
            'confirmed_at' => 'immutable_datetime',
            'declined_at' => 'immutable_datetime',
            'cancelled_at' => 'immutable_datetime',
            'expired_at' => 'immutable_datetime',
            'guest_count' => 'integer',
            'decoration_snapshot' => 'array',
            'catering_snapshot' => 'array',
            'venue_fee_poisha' => 'integer',
            'decoration_fee_poisha' => 'integer',
            'catering_fee_poisha' => 'integer',
            'extras_fee_poisha' => 'integer',
            'admin_fee_poisha' => 'integer',
            'discount_poisha' => 'integer',
            'grand_total_poisha' => 'integer',
            'amount_paid_poisha' => 'integer',
        ];
    }

    public function venueSlot(): BelongsTo
    {
        return $this->belongsTo(VenueSlot::class, 'venue_slot_id');
    }

    public function decorationPackage(): BelongsTo
    {
        return $this->belongsTo(DecorationPackage::class, 'decoration_package_id');
    }

    public function cateringMenu(): BelongsTo
    {
        return $this->belongsTo(CateringMenu::class, 'catering_menu_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(BookingItem::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(BookingPayment::class)->orderByDesc('paid_at')->orderByDesc('id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_user_id');
    }

    public function isHoldExpired(): bool
    {
        return $this->status === self::STATUS_EXPIRED
            || ($this->status === self::STATUS_PENDING && $this->hold_expires_at !== null && $this->hold_expires_at->lessThanOrEqualTo(now('Asia/Dhaka')));
    }
}
