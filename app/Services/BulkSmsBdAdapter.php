<?php

namespace App\Services;

use App\Models\SmsSetting;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class BulkSmsBdAdapter
{
    private const RETRYABLE_CODES = ['1005'];

    /**
     * Send an SMS via BulkSMSBD (/api/smsapi) or simulate in test mode.
     *
     * @return array{
     *   outcome: 'accepted'|'failed',
     *   retryable: bool,
     *   response_code: string|null,
     *   provider_message_id: string|null,
     *   sanitized_response: string|null,
     *   error_message: string|null
     * }
     */
    public function send(SmsSetting $settings, string $normalizedPhone, string $message): array
    {
        if ($settings->test_mode) {
            return [
                'outcome' => 'accepted',
                'retryable' => false,
                'response_code' => 'TEST_202',
                'provider_message_id' => 'TEST-' . uniqid(),
                'sanitized_response' => json_encode([
                    'mode' => 'local_test',
                    'response_code' => 202,
                    'note' => 'Recorded locally in test mode; no live SMS dispatched.',
                ]),
                'error_message' => null,
            ];
        }

        $apiKey = $settings->getDecryptedApiKey();
        $senderId = trim((string) $settings->sender_id);
        $endpoint = trim((string) $settings->api_base_url) ?: 'https://bulksmsbd.net/api/smsapi';

        if (empty($apiKey) || empty($senderId)) {
            return [
                'outcome' => 'failed',
                'retryable' => false,
                'response_code' => 'CONFIG_MISSING',
                'provider_message_id' => null,
                'sanitized_response' => null,
                'error_message' => 'BulkSMSBD API key or Sender ID is not configured.',
            ];
        }

        $isUnicode = preg_match('/[^\x00-\x7F]/', $message) === 1;

        try {
            $response = Http::asForm()
                ->connectTimeout(5)
                ->timeout(10)
                ->post($endpoint, [
                    'api_key' => $apiKey,
                    'type' => $isUnicode ? 'unicode' : 'text',
                    'number' => $normalizedPhone,
                    'senderid' => $senderId,
                    'message' => $message,
                ]);
        } catch (ConnectionException $e) {
            // If connection failed before a response, distinguish connect failure vs ambiguous read timeout.
            $msg = $e->getMessage();
            $isConnectFailure = str_contains(strtolower($msg), 'could not resolve')
                || str_contains(strtolower($msg), 'failed to connect')
                || str_contains(strtolower($msg), 'connection refused');

            return [
                'outcome' => 'failed',
                'retryable' => $isConnectFailure,
                'response_code' => $isConnectFailure ? 'CONNECT_ERROR' : 'AMBIGUOUS_TIMEOUT',
                'provider_message_id' => null,
                'sanitized_response' => null,
                'error_message' => $isConnectFailure
                    ? 'Could not connect to BulkSMSBD gateway.'
                    : 'Request timed out after dispatch; not retrying automatically to avoid duplicate SMS.',
            ];
        }

        $json = $response->json();
        $rawCode = is_array($json) && isset($json['response_code']) ? (string) $json['response_code'] : (string) $response->status();
        $sanitizedBody = $this->sanitizeResponseBody($json ?? $response->body(), $apiKey);

        if ($response->successful() && $rawCode === '202') {
            return [
                'outcome' => 'accepted',
                'retryable' => false,
                'response_code' => '202',
                'provider_message_id' => is_array($json) ? ($json['message_id'] ?? null) : null,
                'sanitized_response' => $sanitizedBody,
                'error_message' => null,
            ];
        }

        $isRetryable = $response->serverError() || $response->status() === 429 || in_array($rawCode, self::RETRYABLE_CODES, true);
        $errorText = is_array($json) ? ($json['error_message'] ?? $json['success_message'] ?? "Provider error code {$rawCode}") : "HTTP {$response->status()}";

        return [
            'outcome' => 'failed',
            'retryable' => $isRetryable,
            'response_code' => $rawCode,
            'provider_message_id' => null,
            'sanitized_response' => $sanitizedBody,
            'error_message' => (string) $errorText,
        ];
    }

    private function sanitizeResponseBody(mixed $body, string $secretApiKey): string
    {
        $text = is_string($body) ? $body : json_encode($body);
        if ($secretApiKey !== '') {
            $text = str_replace($secretApiKey, '[REDACTED]', (string) $text);
        }

        return substr((string) $text, 0, 1500);
    }
}
