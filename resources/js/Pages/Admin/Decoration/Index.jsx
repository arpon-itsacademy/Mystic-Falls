import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Plus, Search, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';

export default function Index({ packages, mediaOptions, filters }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [editingPkg, setEditingPkg] = useState(null);

    const form = useForm({
        name: '',
        description: '',
        price_bdt: '',
        included_services: [''],
        primary_media_id: '',
        gallery_media_ids: [],
        is_published: true,
        is_active: true,
        sort_order: 0,
    });

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route('admin.decoration.index'), { search, status }, { preserveState: true, replace: true });
    };

    const startEdit = (pkg) => {
        setEditingPkg(pkg);
        form.setData({
            name: pkg.name,
            description: pkg.description || '',
            price_bdt: pkg.price_bdt,
            included_services: pkg.included_services?.length ? pkg.included_services : [''],
            primary_media_id: pkg.primary_media_id ? String(pkg.primary_media_id) : '',
            gallery_media_ids: pkg.gallery_media_ids || [],
            is_published: Boolean(pkg.is_published),
            is_active: Boolean(pkg.is_active),
            sort_order: pkg.sort_order ?? 0,
        });
    };

    const submit = (e) => {
        e.preventDefault();
        if (editingPkg) {
            form.put(route('admin.decoration.update', editingPkg.id), {
                onSuccess: () => {
                    setEditingPkg(null);
                    form.reset();
                },
            });
        } else {
            form.post(route('admin.decoration.store'), {
                onSuccess: () => form.reset(),
            });
        }
    };

    return (
        <AdminLayout title="Decoration Packages">
            <Head title="Decoration Packages" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                    <form onSubmit={applyFilters} className="flex flex-wrap gap-2 border-b border-stone-200 p-4">
                        <div className="relative flex-1 min-w-[180px]">
                            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search decoration packages..."
                                className="w-full rounded-lg border border-stone-300 pl-9 pr-3 py-1.5 text-sm"
                            />
                        </div>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        >
                            <option value="">All Statuses</option>
                            <option value="published">Published & Active</option>
                            <option value="draft">Draft</option>
                            <option value="inactive">Deactivated</option>
                        </select>
                        <button
                            type="submit"
                            className="rounded-lg border border-stone-300 bg-stone-50 px-4 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
                        >
                            Filter
                        </button>
                    </form>

                    <div className="divide-y divide-stone-100">
                        {packages.length === 0 ? (
                            <div className="px-4 py-12 text-center text-sm text-stone-500">
                                No decoration packages found. Create your first package on the right.
                            </div>
                        ) : (
                            packages.map((pkg) => (
                                <div key={pkg.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-semibold text-stone-900">{pkg.name}</h3>
                                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                                                {pkg.price_formatted}
                                            </span>
                                            {!pkg.is_published && (
                                                <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                                                    Draft
                                                </span>
                                            )}
                                            {!pkg.is_active && (
                                                <span className="rounded bg-red-50 px-2 py-0.5 text-[11px] text-red-700">
                                                    Inactive
                                                </span>
                                            )}
                                        </div>
                                        {pkg.description && (
                                            <p className="mt-1 text-xs text-stone-600">{pkg.description}</p>
                                        )}
                                        {pkg.included_services?.length > 0 && (
                                            <ul className="mt-2 flex flex-wrap gap-1.5">
                                                {pkg.included_services.map((s, i) => (
                                                    <li
                                                        key={i}
                                                        className="rounded bg-stone-100 px-2 py-0.5 text-[11px] text-stone-700"
                                                    >
                                                        {s}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.patch(
                                                    route('admin.decoration.toggle', pkg.id),
                                                    { field: 'is_published' },
                                                    { preserveScroll: true }
                                                )
                                            }
                                            className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                                            title={pkg.is_published ? 'Unpublish' : 'Publish'}
                                        >
                                            {pkg.is_published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => startEdit(pkg)}
                                            className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (window.confirm(`Delete package "${pkg.name}"?`)) {
                                                    router.delete(route('admin.decoration.destroy', pkg.id));
                                                }
                                            }}
                                            className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Create / Edit Package */}
                <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                    <h2 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                        <Plus className="h-4 w-4 text-emerald-800" />
                        <span>{editingPkg ? `Edit: ${editingPkg.name}` : 'New Decoration Package'}</span>
                    </h2>
                    <form onSubmit={submit} className="mt-4 space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Package Name</label>
                            <input
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Fixed Price (BDT)</label>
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
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Description</label>
                            <textarea
                                rows={2}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-xs font-medium text-stone-700">Included Services</label>
                                <button
                                    type="button"
                                    onClick={() => form.setData('included_services', [...form.data.included_services, ''])}
                                    className="text-xs font-semibold text-emerald-800 hover:underline"
                                >
                                    + Add line
                                </button>
                            </div>
                            <div className="space-y-1.5">
                                {form.data.included_services.map((srv, idx) => (
                                    <div key={idx} className="flex gap-1.5">
                                        <input
                                            type="text"
                                            value={srv}
                                            onChange={(e) => {
                                                const copy = [...form.data.included_services];
                                                copy[idx] = e.target.value;
                                                form.setData('included_services', copy);
                                            }}
                                            placeholder="e.g. Floral Stage Backdrop"
                                            className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                form.setData(
                                                    'included_services',
                                                    form.data.included_services.filter((_, i) => i !== idx)
                                                )
                                            }
                                            className="rounded border border-red-200 px-2 text-xs text-red-600"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {mediaOptions.length > 0 && (
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Cover Photo (from Media)</label>
                                <select
                                    value={form.data.primary_media_id}
                                    onChange={(e) => form.setData('primary_media_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                >
                                    <option value="">None</option>
                                    {mediaOptions.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="flex gap-4 text-xs text-stone-700 pt-1">
                            <label className="flex items-center gap-1.5">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_published}
                                    onChange={(e) => form.setData('is_published', e.target.checked)}
                                />
                                <span>Published</span>
                            </label>
                            <label className="flex items-center gap-1.5">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                />
                                <span>Active</span>
                            </label>
                        </div>

                        <div className="flex gap-2 pt-2">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="flex-1 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                {editingPkg ? 'Update Package' : 'Create Package'}
                            </button>
                            {editingPkg && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingPkg(null);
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
