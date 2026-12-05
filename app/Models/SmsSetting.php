<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;

class SmsSetting extends Model
{
    protected $fillable = [
        'provider',
        'test_mode',
        'master_enabled',
        'customer_on_submit_enabled',
        'admin_on_submit_enabled',
        'customer_on_confirm_enabled',
        'api_key_encrypted',
        'sender_id',
        'api_base_url',
        'admin_numbers',
        'templates',
    ];

    protected $hidden = [
        'api_key_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'test_mode' => 'boolean',
            'master_enabled' => 'boolean',
            'customer_on_submit_enabled' => 'boolean',
            'admin_on_submit_enabled' => 'boolean',
            'customer_on_confirm_enabled' => 'boolean',
            'admin_numbers' => 'array',
            'templates' => 'array',
        ];
    }

    public static function defaultTemplates(): array
    {
        return [
            'customer_submit' => 'Mystic Falls: Booking {booking_reference} for {date} ({slot}) received. Total: {total}. Status: {booking_status}.',
            'admin_submit' => 'New Booking {booking_reference}: {customer_name} on {date} ({slot}). Total: {total}. Status: {booking_status}.',
            'customer_confirm' => 'Mystic Falls: Great news {customer_name}! Booking {booking_reference} for {date} ({slot}) is now {booking_status}. Total: {total}.',
        ];
    }

    public static function current(): self
    {
        $record = static::query()->first();
        if ($record) {
            return $record;
        }

        return static::query()->create([
            'provider' => 'bulksmsbd',
            'test_mode' => true,
            'master_enabled' => false,
            'customer_on_submit_enabled' => true,
            'admin_on_submit_enabled' => true,
            'customer_on_confirm_enabled' => true,
            'sender_id' => '',
            'api_base_url' => 'https://bulksmsbd.net/api/smsapi',
            'admin_numbers' => [],
            'templates' => static::defaultTemplates(),
        ]);
    }

    public function setApiKey(?string $plainKey): void
    {
        $trimmed = trim((string) $plainKey);
        if ($trimmed === '') {
            return;
        }

        $this->api_key_encrypted = Crypt::encryptString($trimmed);
    }

    public function getDecryptedApiKey(): ?string
    {
        if (empty($this->api_key_encrypted)) {
            return null;
        }

        try {
            return Crypt::decryptString($this->api_key_encrypted);
        } catch (\Throwable) {
            return null;
        }
    }

    public function getMaskedApiKey(): string
    {
        $plain = $this->getDecryptedApiKey();
        if (empty($plain)) {
            return '';
        }

        $len = strlen($plain);
        if ($len <= 4) {
            return str_repeat('•', $len);
        }

        return str_repeat('•', max(8, $len - 4)) . substr($plain, -4);
    }
}
