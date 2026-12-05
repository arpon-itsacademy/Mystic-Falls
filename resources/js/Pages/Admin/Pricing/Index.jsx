import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';

export default function Index({ rules, templates, scopes, filters }) {
    const [search, setSearch] = useState(filters.search || '');
    const [scopeFilter, setScopeFilter] = useState(filters.scope_type || '');
    const [templateFilter, setTemplateFilter] = useState(filters.slot_template_id || '');
    const [editingRule, setEditingRule] = useState(null);

    const form = useForm({
        name: '',
        scope_type: 'exact_date',
        slot_template_id: '',
        exact_date: '',
        start_date: '',
        end_date: '',
        year: String(new Date().getFullYear()),
        month: String(new Date().getMonth() + 1),
        price_bdt: '',
        is_active: true,
        notes: '',
    });

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(
            route('admin.pricing.index'),
            { search, scope_type: scopeFilter, slot_template_id: templateFilter },
            { preserveState: true, replace: true }
        );
    };

    const startEdit = (rule) => {
        setEditingRule(rule);
        form.setData({
            name: rule.name,
            scope_type: rule.scope_type,
            slot_template_id: rule.slot_template_id ? String(rule.slot_template_id) : '',
            exact_date: rule.exact_date || '',
            start_date: rule.start_date || '',
            end_date: rule.end_date || '',
            year: rule.year ? String(rule.year) : String(new Date().getFullYear()),
            month: rule.month ? String(rule.month) : '1',
            price_bdt: rule.price_bdt,
            is_active: Boolean(rule.is_active),
            notes: rule.notes || '',
        });
    };

    const submit = (e) => {
        e.preventDefault();
        if (editingRule) {
            form.put(route('admin.pricing.update', editingRule.id), {
                onSuccess: () => {
                    setEditingRule(null);
                    form.reset();
                },
            });
        } else {
            form.post(route('admin.pricing.store'), {
                onSuccess: () => form.reset(),
            });
        }
    };

    return (
        <AdminLayout title="Pricing Rules">
            <Head title="Pricing Rules" />

            <div className="mb-5 rounded-xl border border-stone-200 bg-white p-4 text-xs text-stone-600">
                <span className="font-semibold text-stone-900">Override Precedence:</span>{' '}
                1. Exact Date → 2. Date Range → 3. Specific Month & Year → 4. Base Slot Fee. Within the same level, a slot-specific rule overrides an all-slots rule. Overlapping equally specific active rules are blocked to keep pricing unambiguous.
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                    <form
                        onSubmit={applyFilters}
                        className="flex flex-col gap-2 border-b border-stone-200 p-4 sm:flex-row sm:items-center"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search rules..."
                                className="w-full rounded-lg border border-stone-300 pl-9 pr-3 py-1.5 text-sm"
                            />
                        </div>
                        <select
                            value={scopeFilter}
                            onChange={(e) => setScopeFilter(e.target.value)}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        >
                            <option value="">All Scopes</option>
                            {Object.entries(scopes).map(([k, label]) => (
                                <option key={k} value={k}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <select
                            value={templateFilter}
                            onChange={(e) => setTemplateFilter(e.target.value)}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        >
                            <option value="">Any Template Scope</option>
                            <option value="all">All Slot Templates Only</option>
                            {templates.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.name}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            className="rounded-lg border border-stone-300 bg-stone-50 px-4 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
                        >
                            Filter
                        </button>
                    </form>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-stone-200 text-sm">
                            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                                <tr>
                                    <th className="px-4 py-3">Rule</th>
                                    <th className="px-4 py-3">Scope & Period</th>
                                    <th className="px-4 py-3">Template</th>
                                    <th className="px-4 py-3">Override Fee</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {rules.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-10 text-center text-stone-500">
                                            No pricing overrides configured yet.
                                        </td>
                                    </tr>
                                ) : (
                                    rules.data.map((rule) => (
                                        <tr key={rule.id} className={!rule.is_active ? 'opacity-60' : ''}>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-stone-900">{rule.name}</div>
                                                <div className="text-[11px] text-stone-500">
                                                    {rule.is_active ? 'Active' : 'Inactive'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div className="font-semibold text-stone-800">{rule.scope_label}</div>
                                                <div className="text-stone-500">
                                                    {rule.scope_type === 'exact_date' && rule.exact_date}
                                                    {rule.scope_type === 'date_range' && `${rule.start_date} → ${rule.end_date}`}
                                                    {rule.scope_type === 'month' && `${rule.year}-${String(rule.month).padStart(2, '0')}`}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-stone-700">{rule.slot_template_name}</td>
                                            <td className="px-4 py-3 font-semibold text-emerald-900">{rule.price_formatted}</td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                <div className="inline-flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => startEdit(rule)}
                                                        className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-100"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (window.confirm(`Delete pricing rule "${rule.name}"?`)) {
                                                                router.delete(route('admin.pricing.destroy', rule.id));
                                                            }
                                                        }}
                                                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Add / Edit Form */}
                <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                    <h2 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                        <Plus className="h-4 w-4 text-emerald-800" />
                        <span>{editingRule ? `Edit: ${editingRule.name}` : 'New Pricing Override'}</span>
                    </h2>
                    <form onSubmit={submit} className="mt-4 space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Rule Title</label>
                            <input
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder="e.g. Winter Peak Season"
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Applies To</label>
                            <select
                                value={form.data.slot_template_id}
                                onChange={(e) => form.setData('slot_template_id', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                <option value="">All Slot Templates</option>
                                {templates.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name} (Slot-specific)
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Rule Type</label>
                            <select
                                value={form.data.scope_type}
                                onChange={(e) => form.setData('scope_type', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                {Object.entries(scopes).map(([k, label]) => (
                                    <option key={k} value={k}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                            {form.errors.scope_type && (
                                <p className="mt-1 text-xs text-red-600">{form.errors.scope_type}</p>
                            )}
                        </div>

                        {form.data.scope_type === 'exact_date' && (
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Exact Date</label>
                                <input
                                    type="date"
                                    required
                                    value={form.data.exact_date}
                                    onChange={(e) => form.setData('exact_date', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                        )}

                        {form.data.scope_type === 'date_range' && (
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Start Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.data.start_date}
                                        onChange={(e) => form.setData('start_date', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">End Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.data.end_date}
                                        onChange={(e) => form.setData('end_date', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                            </div>
                        )}

                        {form.data.scope_type === 'month' && (
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Year</label>
                                    <input
                                        type="number"
                                        min="2024"
                                        max="2100"
                                        required
                                        value={form.data.year}
                                        onChange={(e) => form.setData('year', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">Month (1–12)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="12"
                                        required
                                        value={form.data.month}
                                        onChange={(e) => form.setData('month', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-medium text-stone-700">Override Venue Fee (BDT)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={form.data.price_bdt}
                                onChange={(e) => form.setData('price_bdt', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>

                        <label className="flex items-center gap-2 text-xs text-stone-700">
                            <input
                                type="checkbox"
                                checked={form.data.is_active}
                                onChange={(e) => form.setData('is_active', e.target.checked)}
                            />
                            <span>Active</span>
                        </label>

                        <div className="flex gap-2 pt-1">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="flex-1 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                {editingRule ? 'Update Rule' : 'Save Override'}
                            </button>
                            {editingRule && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingRule(null);
                                        form.reset();
                                    }}
                                    className="rounded-lg border border-stone-300 px-3 py-2 text-xs text-stone-700"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}
