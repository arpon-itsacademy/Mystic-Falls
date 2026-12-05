import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { ArrowLeft, ArrowUp, ArrowDown, Trash2, Eye, Plus, Save } from 'lucide-react';

export default function Edit({ page, blockTypes, mediaItems, albums }) {
    const pageForm = useForm({
        title: page.title || '',
        slug: page.slug || '',
        meta_title: page.meta_title || '',
        meta_description: page.meta_description || '',
        status: page.status || 'published',
        sort_order: page.sort_order ?? 0,
    });

    const newSectionForm = useForm({
        block_type: 'rich_text',
        title: '',
        content_json: {},
        is_visible: true,
    });

    return (
        <AdminLayout
            title={`Edit Page: ${page.title}`}
            actions={
                <>
                    <Link
                        href={route('admin.pages.index')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>All Pages</span>
                    </Link>
                    <Link
                        href={route('admin.pages.preview', page.id)}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-900"
                    >
                        <Eye className="h-4 w-4" />
                        <span>Preview</span>
                    </Link>
                </>
            }
        >
            <Head title={`Edit ${page.title}`} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Sections Stack */}
                <div className="lg:col-span-2 space-y-4">
                    {page.sections.length === 0 ? (
                        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
                            No blocks on this page yet. Add your first block from the right panel.
                        </div>
                    ) : (
                        page.sections.map((section) => (
                            <SectionEditorCard
                                key={section.id}
                                section={section}
                                blockLabel={blockTypes[section.block_type] || section.block_type}
                                mediaItems={mediaItems}
                                albums={albums}
                            />
                        ))
                    )}
                </div>

                {/* Right Sidebar: Page Settings + Add Block */}
                <div className="space-y-6">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            pageForm.put(route('admin.pages.update', page.id));
                        }}
                        className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs space-y-3"
                    >
                        <h2 className="text-base font-semibold text-stone-900">Page Settings & SEO</h2>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Page Title</label>
                            <input
                                type="text"
                                required
                                value={pageForm.data.title}
                                onChange={(e) => pageForm.setData('title', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Slug</label>
                            <input
                                type="text"
                                required
                                disabled={page.page_type === 'system'}
                                value={pageForm.data.slug}
                                onChange={(e) => pageForm.setData('slug', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm disabled:bg-stone-100"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Status</label>
                            <select
                                value={pageForm.data.status}
                                onChange={(e) => pageForm.setData('status', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                <option value="published">Published</option>
                                <option value="draft">Draft</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Meta Title</label>
                            <input
                                type="text"
                                value={pageForm.data.meta_title}
                                onChange={(e) => pageForm.setData('meta_title', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Meta Description</label>
                            <textarea
                                rows={2}
                                value={pageForm.data.meta_description}
                                onChange={(e) => pageForm.setData('meta_description', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={pageForm.processing}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                            <Save className="h-4 w-4" />
                            <span>Save Page</span>
                        </button>
                    </form>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            newSectionForm.post(route('admin.pages.sections.store', page.id), {
                                onSuccess: () => newSectionForm.reset('title'),
                            });
                        }}
                        className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs space-y-3"
                    >
                        <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                            <Plus className="h-4 w-4 text-emerald-800" />
                            <span>Add Content Block</span>
                        </h3>
                        <select
                            value={newSectionForm.data.block_type}
                            onChange={(e) => newSectionForm.setData('block_type', e.target.value)}
                            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        >
                            {Object.entries(blockTypes).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            placeholder="Internal block label (optional)"
                            value={newSectionForm.data.title}
                            onChange={(e) => newSectionForm.setData('title', e.target.value)}
                            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        />
                        <button
                            type="submit"
                            className="w-full rounded-lg border border-emerald-800 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
                        >
                            Add Block
                        </button>
                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}

function SectionEditorCard({ section, blockLabel, mediaItems, albums }) {
    const [title, setTitle] = useState(section.title || blockLabel);
    const [visible, setVisible] = useState(Boolean(section.is_visible));
    const [content, setContent] = useState(section.content_json || {});

    const setField = (k, v) => setContent((prev) => ({ ...prev, [k]: v }));

    const save = (e) => {
        e.preventDefault();
        router.put(
            route('admin.pages.sections.update', section.id),
            {
                title,
                is_visible: visible,
                content_json: content,
                sort_order: section.sort_order,
            },
            { preserveScroll: true }
        );
    };

    return (
        <form onSubmit={save} className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                        {blockLabel}
                    </span>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="rounded border border-stone-200 px-2 py-1 text-sm font-semibold text-stone-900"
                    />
                </div>

                <div className="flex items-center gap-1.5">
                    <label className="flex items-center gap-1 text-xs text-stone-600 mr-2">
                        <input
                            type="checkbox"
                            checked={visible}
                            onChange={(e) => setVisible(e.target.checked)}
                        />
                        <span>Visible</span>
                    </label>
                    <button
                        type="button"
                        onClick={() => router.post(route('admin.pages.sections.move', section.id), { direction: 'up' }, { preserveScroll: true })}
                        className="rounded border border-stone-300 p-1 text-stone-600 hover:bg-stone-100"
                        title="Move up"
                    >
                        <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => router.post(route('admin.pages.sections.move', section.id), { direction: 'down' }, { preserveScroll: true })}
                        className="rounded border border-stone-300 p-1 text-stone-600 hover:bg-stone-100"
                        title="Move down"
                    >
                        <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (window.confirm('Remove this section?')) {
                                router.delete(route('admin.pages.sections.destroy', section.id), { preserveScroll: true });
                            }
                        }}
                        className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50"
                        title="Delete"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>

            {section.block_type === 'hero' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                        type="text"
                        placeholder="Eyebrow"
                        value={content.eyebrow || ''}
                        onChange={(e) => setField('eyebrow', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <select
                        value={content.background_media_id || ''}
                        onChange={(e) => setField('background_media_id', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    >
                        <option value="">Background Image (optional)</option>
                        {mediaItems.filter((m) => m.media_type === 'image').map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.title}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        placeholder="Main Heading"
                        value={content.heading || ''}
                        onChange={(e) => setField('heading', e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <textarea
                        rows={2}
                        placeholder="Subheading"
                        value={content.subheading || ''}
                        onChange={(e) => setField('subheading', e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <input
                        type="text"
                        placeholder="Primary Button Label"
                        value={content.primary_cta_label || ''}
                        onChange={(e) => setField('primary_cta_label', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <input
                        type="text"
                        placeholder="Primary Button URL"
                        value={content.primary_cta_href || ''}
                        onChange={(e) => setField('primary_cta_href', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                </div>
            )}

            {section.block_type === 'rich_text' && (
                <div className="space-y-2 text-xs">
                    <input
                        type="text"
                        placeholder="Section Heading"
                        value={content.heading || ''}
                        onChange={(e) => setField('heading', e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <textarea
                        rows={4}
                        placeholder="Rich text / safe HTML (<p>, <strong>, <ul>, <a>...)"
                        value={content.body || ''}
                        onChange={(e) => setField('body', e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 font-mono"
                    />
                </div>
            )}

            {section.block_type === 'image' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <select
                        value={content.media_id || ''}
                        onChange={(e) => setField('media_id', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    >
                        <option value="">Choose image...</option>
                        {mediaItems.filter((m) => m.media_type === 'image').map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.title}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        placeholder="Caption"
                        value={content.caption || ''}
                        onChange={(e) => setField('caption', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                </div>
            )}

            {section.block_type === 'video' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <select
                        value={content.media_id || ''}
                        onChange={(e) => setField('media_id', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    >
                        <option value="">Choose video from library...</option>
                        {mediaItems.filter((m) => m.media_type === 'video').map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.title}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        placeholder="Caption"
                        value={content.caption || ''}
                        onChange={(e) => setField('caption', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                </div>
            )}

            {['facilities', 'packages', 'contact', 'availability_calendar', 'gallery'].includes(section.block_type) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                        type="text"
                        placeholder="Section Heading"
                        value={content.heading || ''}
                        onChange={(e) => setField('heading', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <input
                        type="text"
                        placeholder="Intro Subtitle"
                        value={content.intro || ''}
                        onChange={(e) => setField('intro', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    {section.block_type === 'gallery' && (
                        <select
                            value={content.album_id || ''}
                            onChange={(e) => setField('album_id', e.target.value)}
                            className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-1.5"
                        >
                            <option value="">Show All Published Albums</option>
                            {albums.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.title}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
            )}

            {section.block_type === 'cta' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                        type="text"
                        placeholder="CTA Heading"
                        value={content.heading || ''}
                        onChange={(e) => setField('heading', e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <input
                        type="text"
                        placeholder="Description"
                        value={content.description || ''}
                        onChange={(e) => setField('description', e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <input
                        type="text"
                        placeholder="Button Label"
                        value={content.button_label || ''}
                        onChange={(e) => setField('button_label', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    <input
                        type="text"
                        placeholder="Button URL"
                        value={content.button_href || ''}
                        onChange={(e) => setField('button_href', e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                </div>
            )}

            {section.block_type === 'faq' && (
                <div className="space-y-2 text-xs">
                    <input
                        type="text"
                        placeholder="FAQ Heading"
                        value={content.heading || ''}
                        onChange={(e) => setField('heading', e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5"
                    />
                    {(content.items || []).map((faq, idx) => (
                        <div key={idx} className="rounded border border-stone-200 p-2 space-y-1.5">
                            <input
                                type="text"
                                placeholder="Question"
                                value={faq.question || ''}
                                onChange={(e) => {
                                    const copy = [...(content.items || [])];
                                    copy[idx] = { ...copy[idx], question: e.target.value };
                                    setField('items', copy);
                                }}
                                className="w-full rounded border border-stone-200 px-2 py-1 font-medium"
                            />
                            <textarea
                                rows={2}
                                placeholder="Answer"
                                value={faq.answer || ''}
                                onChange={(e) => {
                                    const copy = [...(content.items || [])];
                                    copy[idx] = { ...copy[idx], answer: e.target.value };
                                    setField('items', copy);
                                }}
                                className="w-full rounded border border-stone-200 px-2 py-1"
                            />
                        </div>
                    ))}
                    <button
                        type="button"
                        onClick={() => setField('items', [...(content.items || []), { question: '', answer: '' }])}
                        className="font-semibold text-emerald-800 hover:underline"
                    >
                        + Add FAQ Item
                    </button>
                </div>
            )}

            <div className="flex justify-end pt-1">
                <button
                    type="submit"
                    className="rounded-lg bg-emerald-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                    Save Block
                </button>
            </div>
        </form>
    );
}
