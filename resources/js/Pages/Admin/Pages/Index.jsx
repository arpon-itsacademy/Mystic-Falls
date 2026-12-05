import React from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Pencil, Eye, Trash2, Plus } from 'lucide-react';

export default function Index({ pages, filters }) {
    const form = useForm({
        title: '',
        slug: '',
        meta_title: '',
        meta_description: '',
        status: 'draft',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post(route('admin.pages.store'));
    };

    return (
        <AdminLayout title="Pages & CMS">
            <Head title="Pages & CMS" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                    <table className="min-w-full divide-y divide-stone-200 text-sm">
                        <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                            <tr>
                                <th className="px-4 py-3">Page Title</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3">Blocks</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                            {pages.map((p) => (
                                <tr key={p.id} className="hover:bg-stone-50/70">
                                    <td className="px-4 py-3">
                                        <Link
                                            href={route('admin.pages.edit', p.id)}
                                            className="font-semibold text-stone-900 hover:text-emerald-800"
                                        >
                                            {p.title}
                                        </Link>
                                        {p.page_type === 'system' && (
                                            <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600">
                                                Core Page
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs text-stone-500">/{p.slug}</td>
                                    <td className="px-4 py-3 text-xs text-stone-600">{p.sections_count}</td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                p.status === 'published'
                                                    ? 'bg-emerald-50 text-emerald-800'
                                                    : 'bg-amber-50 text-amber-800'
                                            }`}
                                        >
                                            {p.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <div className="inline-flex gap-1.5">
                                            <Link
                                                href={route('admin.pages.edit', p.id)}
                                                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                                            >
                                                <Pencil className="h-3 w-3" />
                                                <span>Edit</span>
                                            </Link>
                                            <Link
                                                href={route('admin.pages.preview', p.id)}
                                                target="_blank"
                                                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-100"
                                            >
                                                <Eye className="h-3 w-3" />
                                                <span>Preview</span>
                                            </Link>
                                            {p.page_type !== 'system' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (window.confirm(`Delete page "${p.title}"?`)) {
                                                            router.delete(route('admin.pages.destroy', p.id));
                                                        }
                                                    }}
                                                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs h-fit">
                    <h2 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                        <Plus className="h-4 w-4 text-emerald-800" />
                        <span>Create Custom Page</span>
                    </h2>
                    <form onSubmit={submit} className="mt-4 space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Title</label>
                            <input
                                type="text"
                                required
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Slug (optional)</label>
                            <input
                                type="text"
                                value={form.data.slug}
                                onChange={(e) => form.setData('slug', e.target.value)}
                                placeholder="corporate-events"
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            {form.errors.slug && <p className="mt-1 text-xs text-red-600">{form.errors.slug}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Status</label>
                            <select
                                value={form.data.status}
                                onChange={(e) => form.setData('status', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                            Create Page
                        </button>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}
