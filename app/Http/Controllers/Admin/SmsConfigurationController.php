<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use App\Services\SmsNotificationService;
use App\Support\PhoneNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class SmsConfigurationController extends Controller
{
    public function edit(Request $request): Response
    {
        $settings = SmsSetting::current();
        $statusFilter = trim((string) $request->string('status'));

        $logs = SmsLog::query()
            ->with('booking:id,booking_reference')
            ->when($statusFilter !== '', fn ($q) => $q->where('status', $statusFilter))
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (SmsLog $log) => [
                'id' => $log->id,
                'booking_reference' => $log->booking?->booking_reference,
                'recipient_type' => $log->recipient_type,
                'recipient_phone' => $log->recipient_phone,
                'event_key' => $log->event_key,
                'message_body' => $log->message_body,
                'provider' => $log->provider,
                'is_test_mode' => $log->is_test_mode,
                'status' => $log->status,
                'provider_response_code' => $log->provider_response_code,
                'provider_message_id' => $log->provider_message_id,
                'attempts' => $log->attempts,
                'error_message' => $log->error_message,
                'sent_at' => $log->sent_at?->format('Y-m-d H:i:s'),
                'created_at' => $log->created_at?->format('Y-m-d H:i:s'),
            ]);

        return Inertia::render('Admin/Sms/Edit', [
            'smsConfig' => [
                'provider' => $settings->provider,
                'test_mode' => $settings->test_mode,
                'master_enabled' => $settings->master_enabled,
                'customer_on_submit_enabled' => $settings->customer_on_submit_enabled,
                'admin_on_submit_enabled' => $settings->admin_on_submit_enabled,
                'customer_on_confirm_enabled' => $settings->customer_on_confirm_enabled,
                'has_api_key' => ! empty($settings->api_key_encrypted),
                'masked_api_key' => $settings->getMaskedApiKey(),
                'sender_id' => $settings->sender_id ?? '',
                'api_base_url' => $settings->api_base_url ?: 'https://bulksmsbd.net/api/smsapi',
                'admin_numbers' => $settings->admin_numbers ?? [],
                'templates' => array_replace(SmsSetting::defaultTemplates(), $settings->templates ?? []),
            ],
            'logs' => $logs,
            'statusFilter' => $statusFilter,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'test_mode' => ['boolean'],
            'master_enabled' => ['boolean'],
            'customer_on_submit_enabled' => ['boolean'],
            'admin_on_submit_enabled' => ['boolean'],
            'customer_on_confirm_enabled' => ['boolean'],
            'api_key' => ['nullable', 'string', 'max:255'],
            'clear_api_key' => ['boolean'],
            'sender_id' => ['nullable', 'string', 'max:60'],
            'api_base_url' => ['required', 'url', 'max:255'],
            'admin_numbers' => ['nullable', 'array'],
            'admin_numbers.*' => ['nullable', 'string', 'max:30'],
            'templates.customer_submit' => ['required', 'string', 'max:1000'],
            'templates.admin_submit' => ['required', 'string', 'max:1000'],
            'templates.customer_confirm' => ['required', 'string', 'max:1000'],
        ]);

        $normalizedAdmins = [];
        foreach ($validated['admin_numbers'] ?? [] as $raw) {
            $trimmed = trim((string) $raw);
            if ($trimmed === '') {
                continue;
            }
            try {
                $normalizedAdmins[] = PhoneNormalizer::normalizeBdMobile($trimmed);
            } catch (InvalidArgumentException $e) {
                return back()->withErrors(['admin_numbers' => $e->getMessage()]);
            }
        }

        $settings = SmsSetting::current();
        $settings->fill([
            'test_mode' => (bool) ($validated['test_mode'] ?? true),
            'master_enabled' => (bool) ($validated['master_enabled'] ?? false),
            'customer_on_submit_enabled' => (bool) ($validated['customer_on_submit_enabled'] ?? true),
            'admin_on_submit_enabled' => (bool) ($validated['admin_on_submit_enabled'] ?? true),
            'customer_on_confirm_enabled' => (bool) ($validated['customer_on_confirm_enabled'] ?? true),
            'sender_id' => $validated['sender_id'] ?? '',
            'api_base_url' => $validated['api_base_url'],
            'admin_numbers' => array_values(array_unique($normalizedAdmins)),
            'templates' => $validated['templates'],
        ]);

        if ($request->boolean('clear_api_key')) {
            $settings->api_key_encrypted = null;
        } elseif (! empty($validated['api_key'])) {
            $settings->setApiKey($validated['api_key']);
        }

        $settings->save();

        return back()->with('success', 'SMS configuration saved.');
    }

    public function sendTest(Request $request, SmsNotificationService $smsService): RedirectResponse
    {
        $validated = $request->validate([
            'test_phone' => ['required', 'string', 'max:30'],
            'test_message' => ['required', 'string', 'max:500'],
        ]);

        try {
            $log = $smsService->sendTestSms($validated['test_phone'], $validated['test_message']);
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['test_phone' => $e->getMessage()]);
        }

        if ($log->status === SmsLog::STATUS_ACCEPTED) {
            return back()->with(
                'success',
                $log->is_test_mode
                    ? "Test SMS recorded in local test mode for {$log->recipient_phone}."
                    : "Test SMS accepted by BulkSMSBD for {$log->recipient_phone} (code {$log->provider_response_code})."
            );
        }

        return back()->with('error', "Test SMS failed: {$log->error_message}");
    }
}
