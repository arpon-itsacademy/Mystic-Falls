import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Plus, Trash2, Save } from 'lucide-react';

export default function Edit({ venue, bookingSettings, seoSettings }) {
    const { data, setData, put, processing, errors } = useForm({
        venue: {
            name: venue.name || 'Mystic Falls',
            tagline: venue.tagline || '',
            description: venue.description || '',
            floor_area_sqft: venue.floor_area_sqft ?? '',
            table_count: venue.table_count ?? '',
            seated_capacity: venue.seated_capacity ?? '',
            standing_capacity: venue.standing_capacity ?? '',
            address: venue.address || '',
            directions: venue.directions || '',
            map_embed_url: venue.map_embed_url || '',
            phone: venue.phone || '',
            email: venue.email || '',
            is_demo_content: Boolean(venue.is_demo_content),
            facilities: Array.isArray(venue.facilities) ? venue.facilities : [],
            social_links: Array.isArray(venue.social_links) ? venue.social_links : [],
        },
        booking: {
            pending_hold_minutes: bookingSettings.pending_hold_minutes ?? 60,
            admin_fee_label: bookingSettings.admin_fee_label || 'Venue Service Charge',
            admin_fee_bdt: bookingSettings.admin_fee_bdt ?? '0',
            default_discount_label: bookingSettings.default_discount_label || 'Seasonal Courtesy Discount',
            default_discount_bdt: bookingSettings.default_discount_bdt ?? '0',
        },
        seo: {
            default_title: seoSettings.default_title || '',
            title_suffix: seoSettings.title_suffix || '',
            meta_description: seoSettings.meta_description || '',
        },
    });

    const updateVenueField = (field, value) => {
        setData('venue', { ...data.venue, [field]: value });
    };

    const addFacility = () => {
        updateVenueField('facilities', [...data.venue.facilities, { name: '', description: '' }]);
    };

    const removeFacility = (idx) => {
        updateVenueField(
            'facilities',
            data.venue.facilities.filter((_, i) => i !== idx)
        );
    };

    const addSocial = () => {
        updateVenueField('social_links', [...data.venue.social_links, { platform: 'facebook', label: 'Facebook', url: 'https://' }]);
    };

    const removeSocial = (idx) => {
        updateVenueField(
            'social_links',
            data.venue.social_links.filter((_, i) => i !== idx)
        );
    };

    const submit = (e) => {
        e.preventDefault();
        put(route('admin.settings.update'));
    };

    return (
        <AdminLayout title="Global & Venue Settings">
            <Head title="Settings" />

            <form onSubmit={submit} className="space-y-6 max-w-5xl">
                {/* Venue Profile */}
                <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                        <div>
                            <h2 className="text-lg font-semibold text-stone-900">Venue Specifications & Contact</h2>
                            <p className="text-xs text-stone-500">
                                Displayed on the public Venue Details, Availability, and Contact pages.
                            </p>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.venue.is_demo_content}
                                onChange={(e) => updateVenueField('is_demo_content', e.target.checked)}
                                className="rounded border-amber-400 text-amber-700"
                            />
                            <span>Show "Demo Content" notice</span>
                        </label>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Venue Name</label>
                            <input
                                type="text"
                                required
                                value={data.venue.name}
                                onChange={(e) => updateVenueField('name', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                            {errors['venue.name'] && <p className="mt-1 text-xs text-red-600">{errors['venue.name']}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Tagline</label>
                            <input
                                type="text"
                                value={data.venue.tagline}
                                onChange={(e) => updateVenueField('tagline', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-stone-700">Description</label>
                        <textarea
                            rows={3}
                            value={data.venue.description}
                            onChange={(e) => updateVenueField('description', e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Floor Area (sq ft)</label>
                            <input
                                type="number"
                                min="0"
                                value={data.venue.floor_area_sqft}
                                onChange={(e) => updateVenueField('floor_area_sqft', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Number of Tables</label>
                            <input
                                type="number"
                                min="0"
                                value={data.venue.table_count}
                                onChange={(e) => updateVenueField('table_count', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Seated Dining Capacity</label>
                            <input
                                type="number"
                                min="0"
                                value={data.venue.seated_capacity}
                                onChange={(e) => updateVenueField('seated_capacity', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Standing Capacity</label>
                            <input
                                type="number"
                                min="0"
                                value={data.venue.standing_capacity}
                                onChange={(e) => updateVenueField('standing_capacity', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Phone</label>
                            <input
                                type="text"
                                value={data.venue.phone}
                                onChange={(e) => updateVenueField('phone', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Contact Email</label>
                            <input
                                type="email"
                                value={data.venue.email}
                                onChange={(e) => updateVenueField('email', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Address</label>
                            <textarea
                                rows={2}
                                value={data.venue.address}
                                onChange={(e) => updateVenueField('address', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Directions</label>
                            <textarea
                                rows={2}
                                value={data.venue.directions}
                                onChange={(e) => updateVenueField('directions', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-stone-700">Google Maps Embed URL (optional)</label>
                        <input
                            type="text"
                            value={data.venue.map_embed_url}
                            onChange={(e) => updateVenueField('map_embed_url', e.target.value)}
                            placeholder="https://www.google.com/maps/embed?..."
                            className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                    </div>

                    {/* Facilities */}
                    <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-medium text-stone-700">Facilities & Amenities</label>
                            <button
                                type="button"
                                onClick={addFacility}
                                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Facility</span>
                            </button>
                        </div>
                        <div className="space-y-2">
                            {data.venue.facilities.map((fac, idx) => (
                                <div key={idx} className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="text"
                                        placeholder="Facility title"
                                        value={fac.name}
                                        onChange={(e) => {
                                            const copy = [...data.venue.facilities];
                                            copy[idx] = { ...copy[idx], name: e.target.value };
                                            updateVenueField('facilities', copy);
                                        }}
                                        className="sm:w-1/3 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Short description"
                                        value={fac.description || ''}
                                        onChange={(e) => {
                                            const copy = [...data.venue.facilities];
                                            copy[idx] = { ...copy[idx], description: e.target.value };
                                            updateVenueField('facilities', copy);
                                        }}
                                        className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeFacility(idx)}
                                        className="rounded-lg border border-red-200 px-2.5 py-1.5 text-red-600 hover:bg-red-50"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Social Links */}
                    <div className="pt-2">
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-medium text-stone-700">Social Links</label>
                            <button
                                type="button"
                                onClick={addSocial}
                                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Social Link</span>
                            </button>
                        </div>
                        <div className="space-y-2">
                            {data.venue.social_links.map((soc, idx) => (
                                <div key={idx} className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="text"
                                        placeholder="Platform"
                                        value={soc.platform}
                                        onChange={(e) => {
                                            const copy = [...data.venue.social_links];
                                            copy[idx] = { ...copy[idx], platform: e.target.value };
                                            updateVenueField('social_links', copy);
                                        }}
                                        className="sm:w-1/4 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Label"
                                        value={soc.label}
                                        onChange={(e) => {
                                            const copy = [...data.venue.social_links];
                                            copy[idx] = { ...copy[idx], label: e.target.value };
                                            updateVenueField('social_links', copy);
                                        }}
                                        className="sm:w-1/4 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <input
                                        type="url"
                                        placeholder="https://..."
                                        value={soc.url}
                                        onChange={(e) => {
                                            const copy = [...data.venue.social_links];
                                            copy[idx] = { ...copy[idx], url: e.target.value };
                                            updateVenueField('social_links', copy);
                                        }}
                                        className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeSocial(idx)}
                                        className="rounded-lg border border-red-200 px-2.5 py-1.5 text-red-600 hover:bg-red-50"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Booking Rules & Fees */}
                <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <div className="border-b border-stone-200 pb-3">
                        <h2 className="text-lg font-semibold text-stone-900">Booking Hold & Quote Rules</h2>
                        <p className="text-xs text-stone-500">
                            Timezone: Asia/Dhaka • Currency: BDT (৳). Admin fees and discounts apply to new quotes only.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">
                                Pending Hold Duration (minutes)
                            </label>
                            <input
                                type="number"
                                min="5"
                                max="10080"
                                required
                                value={data.booking.pending_hold_minutes}
                                onChange={(e) =>
                                    setData('booking', { ...data.booking, pending_hold_minutes: e.target.value })
                                }
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Admin Fee Label</label>
                            <input
                                type="text"
                                required
                                value={data.booking.admin_fee_label}
                                onChange={(e) =>
                                    setData('booking', { ...data.booking, admin_fee_label: e.target.value })
                                }
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Admin Fee Amount (BDT)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={data.booking.admin_fee_bdt}
                                onChange={(e) =>
                                    setData('booking', { ...data.booking, admin_fee_bdt: e.target.value })
                                }
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Default Discount Label</label>
                            <input
                                type="text"
                                required
                                value={data.booking.default_discount_label}
                                onChange={(e) =>
                                    setData('booking', { ...data.booking, default_discount_label: e.target.value })
                                }
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">
                                Default Discount Amount (BDT)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={data.booking.default_discount_bdt}
                                onChange={(e) =>
                                    setData('booking', { ...data.booking, default_discount_bdt: e.target.value })
                                }
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                </section>

                {/* SEO Defaults */}
                <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <div className="border-b border-stone-200 pb-3">
                        <h2 className="text-lg font-semibold text-stone-900">Default SEO Metadata</h2>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Default Site Title</label>
                            <input
                                type="text"
                                required
                                value={data.seo.default_title}
                                onChange={(e) => setData('seo', { ...data.seo, default_title: e.target.value })}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Title Suffix</label>
                            <input
                                type="text"
                                value={data.seo.title_suffix}
                                onChange={(e) => setData('seo', { ...data.seo, title_suffix: e.target.value })}
                                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-stone-700">Default Meta Description</label>
                        <textarea
                            rows={2}
                            value={data.seo.meta_description}
                            onChange={(e) => setData('seo', { ...data.seo, meta_description: e.target.value })}
                            className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                    </div>
                </section>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                        <Save className="h-4 w-4" />
                        <span>{processing ? 'Saving...' : 'Save Settings'}</span>
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
