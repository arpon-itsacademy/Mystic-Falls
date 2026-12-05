import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { MessageSquare, Send, Plus, Trash2, ShieldAlert, Save } from 'lucide-react';

const LOG_BADGE = {
    queued: 'bg-amber-50 text-amber-800 border-amber-200',
    accepted: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    failed: 'bg-red-50 text-red-800 border-red-200',
};

export default function Edit({ smsConfig, logs, statusFilter }) {
    const form = useForm({
        test_mode: Boolean(smsConfig.test_mode),
        master_enabled: Boolean(smsConfig.master_enabled),
        customer_on_submit_enabled: Boolean(smsConfig.customer_on_submit_enabled),
        admin_on_submit_enabled: Boolean(smsConfig.admin_on_submit_enabled),
        customer_on_confirm_enabled: Boolean(smsConfig.customer_on_confirm_enabled),
        api_key: '',
        clear_api_key: false,
        sender_id: smsConfig.sender_id || '',
        api_base_url: smsConfig.api_base_url || 'https://bulksmsbd.net/api/smsapi',
        admin_numbers: smsConfig.admin_numbers?.length ? smsConfig.admin_numbers : [''],
        templates: smsConfig.templates,
    });

    const testForm = useForm({
        test_phone: smsConfig.admin_numbers?.[0] || '01700000000',
        test_message: 'Mystic Falls test SMS verification.',
    });

    const submit = (e) => {
        e.preventDefault();
        form.put(route('admin.sms.update'), {
            onSuccess: () => form.setData('api_key', ''),
        });
    };

    const submitTest = (e) => {
        e.preventDefault();
        testForm.post(route('admin.sms.test'), { preserveScroll: true });
    };

    return (
        <AdminLayout title="SMS Configuration (BulkSMSBD)">
            <Head title="SMS Configuration" />

            <div className="space-y-6 max-w-6xl">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <form onSubmit={submit} className="lg:col-span-2 space-y-6">
                        {/* Provider & Switches */}
                        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                                <div>
                                    <h2 className="text-lg font-semibold text-stone-900">
                                        BulkSMSBD Provider & Notification Switches
                                    </h2>
                                    <p className="text-xs text-stone-500">
                                        API keys are encrypted at rest and never returned in plain text.
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                                        form.data.test_mode
                                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                                            : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                    }`}
                                >
                                    {form.data.test_mode ? 'Local Test Mode' : 'Live Delivery Mode'}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                <label className="flex items-center gap-2.5 rounded-lg border border-stone-200 p-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.master_enabled}
                                        onChange={(e) => form.setData('master_enabled', e.target.checked)}
                                    />
                                    <div>
                                        <div className="font-semibold text-stone-900">Master SMS Switch</div>
                                        <div className="text-xs text-stone-500">Enable automated booking SMS</div>
                                    </div>
                                </label>
                                <label className="flex items-center gap-2.5 rounded-lg border border-stone-200 p-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.test_mode}
                                        onChange={(e) => form.setData('test_mode', e.target.checked)}
                                    />
                                    <div>
                                        <div className="font-semibold text-stone-900">Local Test Mode</div>
                                        <div className="text-xs text-stone-500">Log SMS without calling BulkSMSBD</div>
                                    </div>
                                </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <label className="flex items-center gap-2 rounded-lg bg-stone-50 p-3 border border-stone-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.customer_on_submit_enabled}
                                        onChange={(e) => form.setData('customer_on_submit_enabled', e.target.checked)}
                                    />
                                    <span className="font-medium text-stone-800">Customer SMS on Booking Submit</span>
                                </label>
                                <label className="flex items-center gap-2 rounded-lg bg-stone-50 p-3 border border-stone-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.admin_on_submit_enabled}
                                        onChange={(e) => form.setData('admin_on_submit_enabled', e.target.checked)}
                                    />
                                    <span className="font-medium text-stone-800">Admin SMS on Booking Submit</span>
                                </label>
                                <label className="flex items-center gap-2 rounded-lg bg-stone-50 p-3 border border-stone-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.customer_on_confirm_enabled}
                                        onChange={(e) => form.setData('customer_on_confirm_enabled', e.target.checked)}
                                    />
                                    <span className="font-medium text-stone-800">Customer SMS on Confirm</span>
                                </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">
                                        BulkSMSBD API Key{' '}
                                        {smsConfig.has_api_key && (
                                            <span className="font-mono text-emerald-800">
                                                (Stored: {smsConfig.masked_api_key})
                                            </span>
                                        )}
                                    </label>
                                    <input
                                        type="password"
                                        autoComplete="new-password"
                                        placeholder={smsConfig.has_api_key ? 'Enter new key to replace...' : 'Paste BulkSMSBD API key'}
                                        value={form.data.api_key}
                                        onChange={(e) => form.setData('api_key', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                    />
                                    {smsConfig.has_api_key && (
                                        <label className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                                            <input
                                                type="checkbox"
                                                checked={form.data.clear_api_key}
                                                onChange={(e) => form.setData('clear_api_key', e.target.checked)}
                                            />
                                            <span>Clear stored API key</span>
                                        </label>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Sender ID</label>
                                    <input
                                        type="text"
                                        value={form.data.sender_id}
                                        onChange={(e) => form.setData('sender_id', e.target.value)}
                                        placeholder="e.g. 880961761XXXX or Approved Mask"
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-stone-700">API Endpoint URL</label>
                                <input
                                    type="url"
                                    required
                                    value={form.data.api_base_url}
                                    onChange={(e) => form.setData('api_base_url', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
                                />
                            </div>

                            {/* Admin Notification Numbers */}
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-semibold text-stone-700">
                                        Admin Notification Numbers (BD Mobile)
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => form.setData('admin_numbers', [...form.data.admin_numbers, ''])}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        <span>Add Number</span>
                                    </button>
                                </div>
                                {form.errors.admin_numbers && (
                                    <p className="mb-1 text-xs text-red-600">{form.errors.admin_numbers}</p>
                                )}
                                <div className="space-y-2">
                                    {form.data.admin_numbers.map((num, idx) => (
                                        <div key={idx} className="flex gap-2">
                                            <input
                                                type="text"
                                                placeholder="017XXXXXXXX"
                                                value={num}
                                                onChange={(e) => {
                                                    const copy = [...form.data.admin_numbers];
                                                    copy[idx] = e.target.value;
                                                    form.setData('admin_numbers', copy);
                                                }}
                                                className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    form.setData(
                                                        'admin_numbers',
                                                        form.data.admin_numbers.filter((_, i) => i !== idx)
                                                    )
                                                }
                                                className="rounded-lg border border-red-200 px-2.5 text-red-600"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* Message Templates */}
                        <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                            <div>
                                <h2 className="text-lg font-semibold text-stone-900">Message Templates</h2>
                                <p className="text-xs text-stone-500">
                                    Supported placeholders:{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{booking_reference}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{date}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{slot}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{customer_name}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{total}'}</code>,{' '}
                                    <code className="bg-stone-100 px-1 rounded">{'{booking_status}'}</code>
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-stone-700">
                                    Customer SMS on Booking Submit
                                </label>
                                <textarea
                                    rows={2}
                                    required
                                    value={form.data.templates.customer_submit}
                                    onChange={(e) =>
                                        form.setData('templates', { ...form.data.templates, customer_submit: e.target.value })
                                    }
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">
                                    Admin SMS on Booking Submit
                                </label>
                                <textarea
                                    rows={2}
                                    required
                                    value={form.data.templates.admin_submit}
                                    onChange={(e) =>
                                        form.setData('templates', { ...form.data.templates, admin_submit: e.target.value })
                                    }
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">
                                    Customer SMS on Booking Confirmation
                                </label>
                                <textarea
                                    rows={2}
                                    required
                                    value={form.data.templates.customer_confirm}
                                    onChange={(e) =>
                                        form.setData('templates', { ...form.data.templates, customer_confirm: e.target.value })
                                    }
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    <Save className="h-4 w-4" />
                                    <span>{form.processing ? 'Saving...' : 'Save SMS Configuration'}</span>
                                </button>
                            </div>
                        </section>
                    </form>

                    {/* Send Test SMS */}
                    <div className="space-y-6">
                        <form
                            onSubmit={submitTest}
                            className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs space-y-3"
                        >
                            <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                                <MessageSquare className="h-4 w-4 text-emerald-800" />
                                <span>Send Test SMS</span>
                            </h3>
                            <p className="text-xs text-stone-500">
                                Uses the currently saved mode ({smsConfig.test_mode ? 'Local Test Mode' : 'Live BulkSMSBD'}).
                            </p>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Recipient Mobile (BD)</label>
                                <input
                                    type="text"
                                    required
                                    value={testForm.data.test_phone}
                                    onChange={(e) => testForm.setData('test_phone', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                {testForm.errors.test_phone && (
                                    <p className="mt-1 text-xs text-red-600">{testForm.errors.test_phone}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Message</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={testForm.data.test_message}
                                    onChange={(e) => testForm.setData('test_message', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={testForm.processing}
                                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
                            >
                                <Send className="h-4 w-4" />
                                <span>Send Test SMS</span>
                            </button>
                        </form>

                        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-600 space-y-1.5">
                            <div className="font-semibold text-stone-900 flex items-center gap-1.5">
                                <ShieldAlert className="h-4 w-4 text-amber-700" />
                                <span>BulkSMSBD Delivery Status Note</span>
                            </div>
                            <p>
                                BulkSMSBD response code <code className="bg-white px-1 rounded">202</code> indicates the message was <strong>accepted by the provider gateway</strong> for dispatch, not final handset delivery confirmation.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Delivery Logs */}
                <section className="rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
                        <h2 className="text-base font-semibold text-stone-900">SMS Delivery Logs</h2>
                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                router.get(route('admin.sms.edit'), { status: e.target.value }, { preserveState: true })
                            }
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                        >
                            <option value="">All Statuses</option>
                            <option value="queued">Queued</option>
                            <option value="accepted">Accepted by Provider</option>
                            <option value="failed">Failed</option>
                        </select>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-stone-200 text-xs">
                            <thead className="bg-stone-50 text-left font-semibold uppercase tracking-wider text-stone-500">
                                <tr>
                                    <th className="px-4 py-3">Time</th>
                                    <th className="px-4 py-3">Recipient</th>
                                    <th className="px-4 py-3">Event / Ref</th>
                                    <th className="px-4 py-3">Message</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Gateway Code</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {logs.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-10 text-center text-stone-500">
                                            No SMS logs recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    logs.data.map((log) => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-3 whitespace-nowrap text-stone-500">
                                                {log.sent_at || log.created_at}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <div className="font-semibold text-stone-900">{log.recipient_phone}</div>
                                                <div className="text-[11px] uppercase text-stone-500">{log.recipient_type}</div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <div>{log.event_key}</div>
                                                {log.booking_reference && (
                                                    <div className="font-mono text-emerald-900">{log.booking_reference}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 max-w-md text-stone-700">{log.message_body}</td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span
                                                    className={`inline-flex rounded-full border px-2 py-0.5 font-semibold ${
                                                        LOG_BADGE[log.status] || ''
                                                    }`}
                                                >
                                                    {log.status === 'accepted' ? 'Accepted by Provider' : log.status}
                                                </span>
                                                {log.is_test_mode && (
                                                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                                        TEST
                                                    </span>
                                                )}
                                                {log.error_message && (
                                                    <div className="text-red-600 mt-0.5">{log.error_message}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-stone-600">
                                                {log.provider_response_code || '—'} (try {log.attempts})
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
