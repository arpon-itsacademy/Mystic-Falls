import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Plus, Trash2, Save } from 'lucide-react';

export default function Edit({ branding, header, footer, mediaOptions }) {
    const { data, setData, put, processing, errors } = useForm({
        branding: {
            site_name: branding.site_name || 'Mystic Falls',
            primary_color: branding.primary_color || '#14532d',
            accent_color: branding.accent_color || '#b45309',
            surface_color: branding.surface_color || '#fafaf8',
            heading_font: branding.heading_font || 'Cormorant Garamond',
            body_font: branding.body_font || 'Plus Jakarta Sans',
            logo_media_id: branding.logo_media_id || '',
            favicon_media_id: branding.favicon_media_id || '',
        },
        header: {
            brand_text: header.brand_text || 'Mystic Falls',
            logo_media_id: header.logo_media_id || '',
            cta_label: header.cta_label || 'Check Availability',
            cta_href: header.cta_href || '/availability',
            nav_links: header.nav_links || [],
        },
        footer: {
            tagline: footer.tagline || '',
            copyright_text: footer.copyright_text || '',
            contact_phone: footer.contact_phone || '',
            contact_email: footer.contact_email || '',
            contact_address: footer.contact_address || '',
            columns: footer.columns || [],
            social_links: footer.social_links || [],
        },
    });

    const submit = (e) => {
        e.preventDefault();
        put(route('admin.appearance.update'));
    };

    return (
        <AdminLayout title="Appearance & Navigation">
            <Head title="Appearance" />

            <form onSubmit={submit} className="space-y-6 max-w-5xl">
                {/* Branding & Typography */}
                <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <h2 className="text-lg font-semibold text-stone-900 border-b border-stone-200 pb-3">
                        Brand Colors, Typography & Media
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Primary Brand Color</label>
                            <input
                                type="color"
                                value={data.branding.primary_color}
                                onChange={(e) => setData('branding', { ...data.branding, primary_color: e.target.value })}
                                className="mt-1 h-10 w-full rounded border border-stone-300"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Accent Color</label>
                            <input
                                type="color"
                                value={data.branding.accent_color}
                                onChange={(e) => setData('branding', { ...data.branding, accent_color: e.target.value })}
                                className="mt-1 h-10 w-full rounded border border-stone-300"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Surface Color</label>
                            <input
                                type="color"
                                value={data.branding.surface_color}
                                onChange={(e) => setData('branding', { ...data.branding, surface_color: e.target.value })}
                                className="mt-1 h-10 w-full rounded border border-stone-300"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Heading Font</label>
                            <select
                                value={data.branding.heading_font}
                                onChange={(e) => setData('branding', { ...data.branding, heading_font: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            >
                                <option value="Cormorant Garamond">Cormorant Garamond</option>
                                <option value="Playfair Display">Playfair Display</option>
                                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Body Font</label>
                            <select
                                value={data.branding.body_font}
                                onChange={(e) => setData('branding', { ...data.branding, body_font: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            >
                                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                                <option value="Cormorant Garamond">Cormorant Garamond</option>
                            </select>
                        </div>
                    </div>
                </section>

                {/* Header */}
                <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <h2 className="text-lg font-semibold text-stone-900 border-b border-stone-200 pb-3">
                        Header & Navigation Menu
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Brand Text</label>
                            <input
                                type="text"
                                required
                                value={data.header.brand_text}
                                onChange={(e) => setData('header', { ...data.header, brand_text: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Booking CTA Label</label>
                            <input
                                type="text"
                                required
                                value={data.header.cta_label}
                                onChange={(e) => setData('header', { ...data.header, cta_label: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Booking CTA URL</label>
                            <input
                                type="text"
                                required
                                value={data.header.cta_href}
                                onChange={(e) => setData('header', { ...data.header, cta_href: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-semibold text-stone-700">Navigation Links</label>
                            <button
                                type="button"
                                onClick={() =>
                                    setData('header', {
                                        ...data.header,
                                        nav_links: [...data.header.nav_links, { label: '', href: '/' }],
                                    })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Link</span>
                            </button>
                        </div>
                        <div className="space-y-2">
                            {data.header.nav_links.map((lnk, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="Label"
                                        value={lnk.label}
                                        onChange={(e) => {
                                            const copy = [...data.header.nav_links];
                                            copy[idx] = { ...copy[idx], label: e.target.value };
                                            setData('header', { ...data.header, nav_links: copy });
                                        }}
                                        className="w-1/3 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="/path"
                                        value={lnk.href}
                                        onChange={(e) => {
                                            const copy = [...data.header.nav_links];
                                            copy[idx] = { ...copy[idx], href: e.target.value };
                                            setData('header', { ...data.header, nav_links: copy });
                                        }}
                                        className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setData('header', {
                                                ...data.header,
                                                nav_links: data.header.nav_links.filter((_, i) => i !== idx),
                                            })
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

                {/* Footer */}
                <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <h2 className="text-lg font-semibold text-stone-900 border-b border-stone-200 pb-3">
                        Footer Content, Columns & Copyright
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Footer Tagline</label>
                            <textarea
                                rows={2}
                                value={data.footer.tagline}
                                onChange={(e) => setData('footer', { ...data.footer, tagline: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-700">Copyright Text</label>
                            <input
                                type="text"
                                required
                                value={data.footer.copyright_text}
                                onChange={(e) => setData('footer', { ...data.footer, copyright_text: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <input
                            type="text"
                            placeholder="Phone"
                            value={data.footer.contact_phone}
                            onChange={(e) => setData('footer', { ...data.footer, contact_phone: e.target.value })}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        />
                        <input
                            type="email"
                            placeholder="Email"
                            value={data.footer.contact_email}
                            onChange={(e) => setData('footer', { ...data.footer, contact_email: e.target.value })}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        />
                        <input
                            type="text"
                            placeholder="Address"
                            value={data.footer.contact_address}
                            onChange={(e) => setData('footer', { ...data.footer, contact_address: e.target.value })}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                </section>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                        <Save className="h-4 w-4" />
                        <span>{processing ? 'Saving...' : 'Save Appearance'}</span>
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
