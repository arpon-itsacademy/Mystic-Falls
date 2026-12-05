<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SmsLog extends Model
{
    public const STATUS_QUEUED = 'queued';
    public const STATUS_ACCEPTED = 'accepted';
    public const STATUS_FAILED = 'failed';

    protected $fillable = [
        'booking_id',
        'recipient_type',
        'recipient_phone',
        'event_key',
        'message_body',
        'provider',
        'is_test_mode',
        'status',
        'provider_response_code',
        'provider_message_id',
        'provider_response_raw',
        'attempts',
        'error_message',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'is_test_mode' => 'boolean',
            'attempts' => 'integer',
            'sent_at' => 'immutable_datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
