<?php

namespace App\Jobs;

use App\Models\SmsLog;
use App\Models\SmsSetting;
use App\Services\BulkSmsBdAdapter;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SendSmsJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [15, 60];

    public function __construct(
        public readonly int $smsLogId
    ) {
    }

    public function handle(BulkSmsBdAdapter $adapter): void
    {
        $log = SmsLog::query()->find($this->smsLogId);
        if (! $log) {
            return;
        }

        // Never resend if provider already accepted the message.
        if ($log->status === SmsLog::STATUS_ACCEPTED) {
            return;
        }

        $settings = SmsSetting::current();
        $result = $adapter->send($settings, $log->recipient_phone, $log->message_body);

        $attempts = (int) $log->attempts + 1;

        if ($result['outcome'] === 'accepted') {
            $log->update([
                'status' => SmsLog::STATUS_ACCEPTED,
                'is_test_mode' => $settings->test_mode,
                'provider_response_code' => $result['response_code'],
                'provider_message_id' => $result['provider_message_id'],
                'provider_response_raw' => $result['sanitized_response'],
                'attempts' => $attempts,
                'error_message' => null,
                'sent_at' => CarbonImmutable::now('Asia/Dhaka'),
            ]);

            return;
        }

        $log->update([
            'status' => SmsLog::STATUS_FAILED,
            'is_test_mode' => $settings->test_mode,
            'provider_response_code' => $result['response_code'],
            'provider_response_raw' => $result['sanitized_response'],
            'attempts' => $attempts,
            'error_message' => $result['error_message'],
        ]);

        if ($result['retryable'] && $this->attempts() < $this->tries) {
            $delay = $this->backoff[$this->attempts() - 1] ?? 60;
            $this->release($delay);
        }
    }
}
