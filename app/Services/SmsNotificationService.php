<?php

namespace App\Services;

use App\Jobs\SendSmsJob;
use App\Models\Booking;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use App\Support\Money;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\Log;

class SmsNotificationService
{
    public function handleBookingCreated(Booking $booking, string $initialStatus, bool $isManual = false): void
    {
        try {
            $settings = SmsSetting::current();
            if (! $settings->master_enabled) {
                return;
            }

            $templates = array_replace(SmsSetting::defaultTemplates(), $settings->templates ?? []);

            if ($settings->customer_on_submit_enabled) {
                $body = $this->renderTemplate($templates['customer_submit'], $booking);
                $this->queueMessage($booking->id, 'customer', $booking->customer_phone_normalized, 'booking_submitted_customer', $body, $settings);
            }

            if ($settings->admin_on_submit_enabled && ! empty($settings->admin_numbers)) {
                $body = $this->renderTemplate($templates['admin_submit'], $booking);
                foreach ($settings->admin_numbers as $num) {
                    if (PhoneNormalizer::isValidBdMobile((string) $num)) {
                        $this->queueMessage(
                            $booking->id,
                            'admin',
                            PhoneNormalizer::normalizeBdMobile((string) $num),
                            'booking_submitted_admin',
                            $body,
                            $settings
                        );
                    }
                }
            }
        } catch (\Throwable $e) {
            Log::warning('SMS queueing failed after booking creation (booking preserved): ' . $e->getMessage());
        }
    }

    public function handleBookingConfirmed(Booking $booking): void
    {
        try {
            $settings = SmsSetting::current();
            if (! $settings->master_enabled || ! $settings->customer_on_confirm_enabled) {
                return;
            }

            $templates = array_replace(SmsSetting::defaultTemplates(), $settings->templates ?? []);
            $body = $this->renderTemplate($templates['customer_confirm'], $booking);
            $this->queueMessage($booking->id, 'customer', $booking->customer_phone_normalized, 'booking_confirmed_customer', $body, $settings);
        } catch (\Throwable $e) {
            Log::warning('SMS queueing failed after booking confirmation: ' . $e->getMessage());
        }
    }

    public function sendTestSms(string $phone, string $message): SmsLog
    {
        $settings = SmsSetting::current();
        $normalized = PhoneNormalizer::normalizeBdMobile($phone);

        $log = SmsLog::create([
            'booking_id' => null,
            'recipient_type' => 'test',
            'recipient_phone' => $normalized,
            'event_key' => 'admin_test_sms',
            'message_body' => $message,
            'provider' => $settings->provider,
            'is_test_mode' => $settings->test_mode,
            'status' => SmsLog::STATUS_QUEUED,
            'attempts' => 0,
        ]);

        SendSmsJob::dispatchSync($log->id);

        return $log->fresh();
    }

    public function renderTemplate(string $template, Booking $booking): string
    {
        $replacements = [
            '{booking_reference}' => $booking->booking_reference,
            '{date}' => $booking->slot_date->toDateString(),
            '{slot}' => $booking->slot_name,
            '{customer_name}' => $booking->customer_name,
            '{total}' => Money::formatBdt($booking->grand_total_poisha),
            '{booking_status}' => Booking::STATUSES[$booking->status] ?? ucfirst($booking->status),
        ];

        return strtr($template, $replacements);
    }

    private function queueMessage(
        ?int $bookingId,
        string $recipientType,
        string $normalizedPhone,
        string $eventKey,
        string $messageBody,
        SmsSetting $settings
    ): void {
        $log = SmsLog::create([
            'booking_id' => $bookingId,
            'recipient_type' => $recipientType,
            'recipient_phone' => $normalizedPhone,
            'event_key' => $eventKey,
            'message_body' => $messageBody,
            'provider' => $settings->provider,
            'is_test_mode' => $settings->test_mode,
            'status' => SmsLog::STATUS_QUEUED,
            'attempts' => 0,
        ]);

        SendSmsJob::dispatch($log->id);
    }
}
