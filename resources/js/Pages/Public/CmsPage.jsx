import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import {
    CalendarCheck,
    MapPin,
    Phone,
    Mail,
    ChevronDown,
    Sparkles,
    UtensilsCrossed,
    Clock,
    PlayCircle,
    ArrowRight,
    CheckCircle2,
} from 'lucide-react';

export default function CmsPage({
    page,
    sections,
    venue,
    albums,
    decorationPackages,
    cateringMenus,
    cateringCategories,
    upcomingSlots,
    isPreview = false,
}) {
    const { siteSettings } = usePage().props;
    const seo = siteSettings?.seo || {};
    const titleSuffix = seo.title_suffix ?? ' | Mystic Falls';
    const metaTitle = page.meta_title || `${page.title}${titleSuffix}`;
    const metaDescription = page.meta_description || seo.meta_description || '';

    return (
        <PublicLayout>
            <Head title={metaTitle}>
                {metaDescription && <meta name="description" content={metaDescription} />}
            </Head>

            {isPreview && (
                <div className="bg-amber-400 text-stone-950 text-center py-2 px-4 text-xs font-semibold">
                    CMS PREVIEW MODE — Status: {page.status.toUpperCase()} • Only visible to staff
                </div>
            )}

            {sections.length === 0 ? (
                <div className="mx-auto max-w-4xl px-4 py-20 text-center">
                    <h1 className="font-heading text-4xl font-bold text-stone-900">{page.title}</h1>
                    <p className="mt-3 text-sm text-stone-500">
                        This page has no visible sections yet. Add blocks in the CMS Pages editor.
                    </p>
                </div>
            ) : (
                sections.map((section) => (
                    <SectionRenderer
                        key={section.id}
                        section={section}
                        venue={venue}
                        albums={albums}
                        decorationPackages={decorationPackages}
                        cateringMenus={cateringMenus}
                        cateringCategories={cateringCategories}
                        upcomingSlots={upcomingSlots}
                    />
                ))
            )}
        </PublicLayout>
    );
}

function SectionRenderer({
    section,
    venue,
    albums,
    decorationPackages,
    cateringMenus,
    cateringCategories,
    upcomingSlots,
}) {
    const c = section.content || {};

    switch (section.block_type) {
        case 'hero':
            return (
                <section className="relative overflow-hidden bg-[#102018] text-white">
                    {c.background_url && (
                        <img
                            src={c.background_url}
                            alt={c.heading || venue?.name}
                            className="absolute inset-0 h-full w-full object-cover opacity-35"
                        />
                    )}
                    <div className="relative mx-auto max-w-7xl px-4 py-20 sm:py-28 sm:px-6 lg:px-8">
                        <div className="max-w-3xl">
                            {(c.eyebrow || venue?.is_demo_content) && (
                                <span className="inline-block rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
                                    {c.eyebrow || 'Demo Content'}
                                </span>
                            )}
                            <h1 className="mt-4 font-heading text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]">
                                {c.heading || venue?.name}
                            </h1>
                            {c.subheading && (
                                <p className="mt-5 text-base sm:text-lg text-emerald-100/85 leading-relaxed">
                                    {c.subheading}
                                </p>
                            )}
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link
                                    href={c.primary_cta_href || '/availability'}
                                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-amber-500 transition"
                                >
                                    <CalendarCheck className="h-4 w-4" />
                                    <span>{c.primary_cta_label || 'Check Availability'}</span>
                                </Link>
                                {c.secondary_cta_label && (
                                    <Link
                                        href={c.secondary_cta_href || '/venue'}
                                        className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
                                    >
                                        <span>{c.secondary_cta_label}</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            );

        case 'rich_text':
            return (
                <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
                    {c.heading && (
                        <h2 className="font-heading text-3xl font-bold text-stone-900 mb-4">{c.heading}</h2>
                    )}
                    <div
                        className="prose prose-stone max-w-none text-stone-700 leading-relaxed space-y-3"
                        dangerouslySetInnerHTML={{ __html: c.body || '' }}
                    />
                </section>
            );

        case 'image':
            return (
                <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                    {c.media_url && (
                        <figure className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                            <img src={c.media_url} alt={c.caption || section.title} className="w-full max-h-[540px] object-cover" />
                            {c.caption && (
                                <figcaption className="px-5 py-3 text-xs text-stone-600 bg-stone-50 border-t border-stone-200">
                                    {c.caption}
                                </figcaption>
                            )}
                        </figure>
                    )}
                </section>
            );

        case 'video':
            return (
                <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
                    {c.heading && (
                        <h2 className="font-heading text-3xl font-bold text-stone-900 mb-4">{c.heading}</h2>
                    )}
                    {(c.media_url || c.video_url) && (
                        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-black shadow-sm">
                            <video
                                controls
                                poster={c.poster_url || undefined}
                                src={c.media_url || c.video_url}
                                className="w-full max-h-[520px]"
                            />
                            {c.caption && (
                                <div className="bg-stone-900 px-4 py-2.5 text-xs text-stone-300">{c.caption}</div>
                            )}
                        </div>
                    )}
                </section>
            );

        case 'facilities':
            return (
                <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="max-w-2xl">
                        {venue?.is_demo_content && (
                            <span className="inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-900 mb-2">
                                Demo Content
                            </span>
                        )}
                        <h2 className="font-heading text-3xl sm:text-4xl font-bold text-stone-900">
                            {c.heading || venue?.name}
                        </h2>
                        <p className="mt-2 text-sm sm:text-base text-stone-600">
                            {c.intro || venue?.description}
                        </p>
                    </div>

                    <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <StatCard value={venue?.floor_area_sqft ? `${venue.floor_area_sqft.toLocaleString()} sq ft` : '—'} label="Total Floor Area" />
                        <StatCard value={venue?.table_count ?? '—'} label="Dining Tables" />
                        <StatCard value={venue?.seated_capacity ?? '—'} label="Seated Dining Capacity" />
                        <StatCard value={venue?.standing_capacity ?? '—'} label="Reception Standing" />
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {(venue?.facilities || []).map((fac, idx) => (
                            <div key={idx} className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                                <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                                    <CheckCircle2 className="h-4 w-4 text-amber-700 shrink-0" />
                                    <span>{fac.name}</span>
                                </div>
                                {fac.description && (
                                    <p className="mt-2 text-xs text-stone-600 leading-relaxed">{fac.description}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            );

        case 'availability_calendar':
            return (
                <section className="bg-white border-y border-stone-200 py-16 px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-7xl">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-stone-900">
                                    {c.heading || 'Upcoming Availability'}
                                </h2>
                                {c.intro && <p className="mt-1.5 text-sm text-stone-600">{c.intro}</p>}
                            </div>
                            <Link
                                href="/availability"
                                className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 shrink-0"
                            >
                                <CalendarCheck className="h-4 w-4" />
                                <span>Open Full Booking Calendar</span>
                            </Link>
                        </div>

                        {upcomingSlots.length === 0 ? (
                            <div className="mt-8 rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
                                Upcoming slots will appear here as soon as dates are published.
                            </div>
                        ) : (
                            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {upcomingSlots.map((slot) => (
                                    <div key={slot.id} className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-semibold text-stone-500">{slot.slot_date}</span>
                                                <span className="rounded-full bg-white border border-stone-200 px-2 py-0.5 text-[10px] font-semibold uppercase">
                                                    {slot.public_status}
                                                </span>
                                            </div>
                                            <div className="mt-1 font-semibold text-stone-900">{slot.name}</div>
                                            <div className="mt-1 text-xs text-stone-500 flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                <span>
                                                    {slot.start_time_label} – {slot.end_time_label}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between border-t border-stone-200 pt-3">
                                            <span className="font-bold text-emerald-950">{slot.resolved_price_formatted}</span>
                                            {slot.public_status === 'available' && (
                                                <Link
                                                    href={`/availability?slot=${slot.id}`}
                                                    className="text-xs font-semibold text-amber-800 hover:underline"
                                                >
                                                    Book →
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            );

        case 'packages':
            return (
                <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
                    <div className="max-w-2xl">
                        <h2 className="font-heading text-3xl sm:text-4xl font-bold text-stone-900">
                            {c.heading || 'Packages & Catering'}
                        </h2>
                        {c.intro && <p className="mt-2 text-sm sm:text-base text-stone-600">{c.intro}</p>}
                    </div>

                    {/* Decoration Packages */}
                    <div>
                        <h3 className="text-lg font-semibold text-stone-900 flex items-center gap-2 mb-4">
                            <Sparkles className="h-5 w-5 text-amber-700" />
                            <span>Decoration Packages</span>
                        </h3>
                        {decorationPackages.length === 0 ? (
                            <p className="text-sm text-stone-500">No published decoration packages yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                {decorationPackages.map((pkg) => (
                                    <div key={pkg.id} className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs flex flex-col">
                                        {pkg.image_url && (
                                            <img src={pkg.image_url} alt={pkg.name} className="h-44 w-full object-cover" />
                                        )}
                                        <div className="p-5 flex-1 flex flex-col justify-between">
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <h4 className="font-semibold text-stone-900">{pkg.name}</h4>
                                                    <span className="font-bold text-emerald-950 shrink-0">{pkg.price_formatted}</span>
                                                </div>
                                                {pkg.description && (
                                                    <p className="mt-2 text-xs text-stone-600">{pkg.description}</p>
                                                )}
                                                {pkg.included_services?.length > 0 && (
                                                    <ul className="mt-3 space-y-1 text-xs text-stone-600 list-disc pl-4">
                                                        {pkg.included_services.map((s, i) => (
                                                            <li key={i}>{s}</li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Preset Catering Menus */}
                    <div>
                        <h3 className="text-lg font-semibold text-stone-900 flex items-center gap-2 mb-4">
                            <UtensilsCrossed className="h-5 w-5 text-amber-700" />
                            <span>Catering Preset Menus</span>
                        </h3>
                        {cateringMenus.length === 0 ? (
                            <p className="text-sm text-stone-500">No published catering menus yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                {cateringMenus.map((menu) => (
                                    <div key={menu.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="font-semibold text-stone-900">{menu.name}</h4>
                                            <span className="font-bold text-emerald-950 shrink-0 text-sm">
                                                {menu.base_price_formatted}/head
                                            </span>
                                        </div>
                                        {menu.description && <p className="text-xs text-stone-600">{menu.description}</p>}
                                        {menu.included_items.length > 0 && (
                                            <div className="text-xs text-stone-600">
                                                <span className="font-semibold text-stone-800">Includes:</span>{' '}
                                                {menu.included_items.join(', ')}
                                            </div>
                                        )}
                                        {menu.tiers.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {menu.tiers.map((t, i) => (
                                                    <span key={i} className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] text-amber-900">
                                                        {t.min_guests}–{t.max_guests ?? '∞'}: {t.price_formatted}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            );

        case 'gallery': {
            const targetAlbums = c.album_id
                ? albums.filter((a) => Number(a.id) === Number(c.album_id))
                : albums;
            return (
                <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
                    <div className="max-w-2xl">
                        <h2 className="font-heading text-3xl sm:text-4xl font-bold text-stone-900">
                            {c.heading || 'Photo & Video Gallery'}
                        </h2>
                        {c.intro && <p className="mt-2 text-sm text-stone-600">{c.intro}</p>}
                    </div>

                    {targetAlbums.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-stone-300 p-12 text-center text-sm text-stone-500">
                            Upload photos or videos and organize them into published albums in Media Library.
                        </div>
                    ) : (
                        targetAlbums.map((album) => (
                            <div key={album.id} className="space-y-4">
                                <div>
                                    <h3 className="font-heading text-2xl font-semibold text-stone-900">{album.title}</h3>
                                    {album.description && (
                                        <p className="text-sm text-stone-600 mt-1">{album.description}</p>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {album.items.map((item) => (
                                        <figure
                                            key={item.id}
                                            className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs"
                                        >
                                            {item.media_type === 'video' ? (
                                                <div className="relative bg-black">
                                                    <video controls src={item.url} className="h-56 w-full object-cover" />
                                                </div>
                                            ) : (
                                                <img
                                                    src={item.url}
                                                    alt={item.alt_text || item.title}
                                                    className="h-56 w-full object-cover"
                                                />
                                            )}
                                            <figcaption className="px-4 py-3 text-xs text-stone-700">
                                                <div className="font-semibold text-stone-900">{item.title}</div>
                                                {item.caption && <div className="mt-0.5 text-stone-500">{item.caption}</div>}
                                            </figcaption>
                                        </figure>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </section>
            );
        }

        case 'faq':
            return <FaqSection heading={c.heading} items={c.items || []} />;

        case 'contact':
            return (
                <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10 shadow-xs grid grid-cols-1 gap-8 lg:grid-cols-2">
                        <div className="space-y-4">
                            <h2 className="font-heading text-3xl font-bold text-stone-900">
                                {c.heading || 'Contact & Directions'}
                            </h2>
                            {c.intro && <p className="text-sm text-stone-600">{c.intro}</p>}

                            <div className="space-y-3 pt-2 text-sm text-stone-700">
                                {venue?.address && (
                                    <div className="flex items-start gap-2.5">
                                        <MapPin className="h-4 w-4 text-amber-700 mt-1 shrink-0" />
                                        <div>
                                            <div className="font-semibold text-stone-900">Address</div>
                                            <div>{venue.address}</div>
                                        </div>
                                    </div>
                                )}
                                {venue?.directions && (
                                    <div className="rounded-xl bg-stone-50 p-4 border border-stone-200 text-xs text-stone-600 leading-relaxed">
                                        <div className="font-semibold text-stone-800 mb-1">Directions</div>
                                        {venue.directions}
                                    </div>
                                )}
                                {venue?.phone && (
                                    <div className="flex items-center gap-2.5">
                                        <Phone className="h-4 w-4 text-amber-700 shrink-0" />
                                        <span>{venue.phone}</span>
                                    </div>
                                )}
                                {venue?.email && (
                                    <div className="flex items-center gap-2.5">
                                        <Mail className="h-4 w-4 text-amber-700 shrink-0" />
                                        <span>{venue.email}</span>
                                    </div>
                                )}
                            </div>

                            {venue?.social_links?.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {venue.social_links.map((s, idx) => (
                                        <a
                                            key={idx}
                                            href={s.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                                        >
                                            {s.label}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-stone-200 bg-stone-100 overflow-hidden min-h-[260px] flex items-center justify-center">
                            {venue?.map_embed_url ? (
                                <iframe
                                    src={venue.map_embed_url}
                                    className="h-full w-full min-h-[280px] border-0"
                                    loading="lazy"
                                    title="Mystic Falls Location Map"
                                />
                            ) : (
                                <div className="p-6 text-center text-xs text-stone-500">
                                    Add a Google Maps Embed URL in Settings to display an interactive map here.
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            );

        case 'cta':
            return (
                <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                    <div className="rounded-2xl bg-emerald-950 px-6 py-12 text-center text-white shadow-sm sm:px-12">
                        <h2 className="font-heading text-3xl sm:text-4xl font-bold">{c.heading}</h2>
                        {c.description && (
                            <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-emerald-100/80">
                                {c.description}
                            </p>
                        )}
                        <div className="mt-6">
                            <Link
                                href={c.button_href || '/availability'}
                                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-500 transition"
                            >
                                <CalendarCheck className="h-4 w-4" />
                                <span>{c.button_label || 'Check Availability'}</span>
                            </Link>
                        </div>
                    </div>
                </section>
            );

        default:
            return null;
    }
}

function StatCard({ value, label }) {
    return (
        <div className="rounded-xl border border-stone-200 bg-white p-5 text-center shadow-xs">
            <div className="font-heading text-2xl sm:text-3xl font-bold text-emerald-950">{value}</div>
            <div className="mt-1 text-xs font-medium text-stone-500">{label}</div>
        </div>
    );
}

function FaqSection({ heading, items }) {
    const [openIdx, setOpenIdx] = useState(0);
    return (
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-stone-900 mb-6">
                {heading || 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-3">
                {items.map((item, idx) => {
                    const isOpen = openIdx === idx;
                    return (
                        <div key={idx} className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                                className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-stone-900 text-sm sm:text-base"
                            >
                                <span>{item.question}</span>
                                <ChevronDown
                                    className={`h-4 w-4 shrink-0 text-stone-500 transition-transform ${
                                        isOpen ? 'rotate-180' : ''
                                    }`}
                                />
                            </button>
                            {isOpen && (
                                <div className="border-t border-stone-100 px-5 py-4 text-sm text-stone-600 leading-relaxed">
                                    {item.answer}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
