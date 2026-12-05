import React, { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { CalendarCheck, Menu, X, Phone, Mail, MapPin } from 'lucide-react';

export default function PublicLayout({ children }) {
    const { siteSettings, venueSummary } = usePage().props;
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const branding = siteSettings?.branding || {};
    const header = siteSettings?.header || {};
    const footer = siteSettings?.footer || {};

    const navLinks = Array.isArray(header.nav_links) && header.nav_links.length > 0
        ? header.nav_links
        : [
              { label: 'Home', href: '/' },
              { label: 'Venue Details', href: '/venue' },
              { label: 'Availability & Booking', href: '/availability' },
              { label: 'Packages', href: '/packages' },
              { label: 'Gallery', href: '/gallery' },
              { label: 'FAQ', href: '/faq' },
              { label: 'Contact', href: '/contact' },
          ];

    const primaryColor = branding.primary_color || '#14532d';
    const accentColor = branding.accent_color || '#b45309';
    const surfaceColor = branding.surface_color || '#fafaf8';

    const styleVars = {
        '--mf-primary': primaryColor,
        '--mf-accent': accentColor,
        '--mf-surface': surfaceColor,
        '--mf-heading-font': `'${branding.heading_font || 'Cormorant Garamond'}', Georgia, serif`,
        '--mf-body-font': `'${branding.body_font || 'Plus Jakarta Sans'}', system-ui, sans-serif`,
    };

    return (
        <div style={styleVars} className="min-h-screen flex flex-col bg-[var(--mf-surface)] text-stone-900 font-body">
            <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="flex items-center gap-2.5">
                        {header.logo_url || branding.logo_url ? (
                            <img
                                src={header.logo_url || branding.logo_url}
                                alt={header.brand_text || venueSummary?.name || 'Mystic Falls'}
                                className="h-9 w-auto object-contain"
                            />
                        ) : (
                            <span
                                style={{ color: primaryColor }}
                                className="font-heading text-2xl sm:text-3xl font-bold tracking-tight"
                            >
                                {header.brand_text || venueSummary?.name || 'Mystic Falls'}
                            </span>
                        )}
                    </Link>

                    <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-700">
                        {navLinks.map((item, idx) => (
                            <Link
                                key={idx}
                                href={item.href}
                                className="hover:text-[var(--mf-primary)] transition-colors"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href={header.cta_href || '/availability'}
                            style={{ backgroundColor: primaryColor }}
                            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-xs hover:opacity-95 transition"
                        >
                            <CalendarCheck className="h-4 w-4" />
                            <span>{header.cta_label || 'Check Availability'}</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="lg:hidden rounded-lg border border-stone-200 p-2 text-stone-700"
                            aria-label="Toggle menu"
                        >
                            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-2">
                        {navLinks.map((item, idx) => (
                            <Link
                                key={idx}
                                href={item.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                            >
                                {item.label}
                            </Link>
                        ))}
                        <Link
                            href={header.cta_href || '/availability'}
                            onClick={() => setMobileMenuOpen(false)}
                            style={{ backgroundColor: primaryColor }}
                            className="mt-2 flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
                        >
                            <CalendarCheck className="h-4 w-4" />
                            <span>{header.cta_label || 'Check Availability'}</span>
                        </Link>
                    </div>
                )}
            </header>

            <main className="flex-1">{children}</main>

            <footer className="bg-[#111d17] text-stone-300 border-t border-emerald-950">
                <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
                        <div className="md:col-span-2 space-y-3">
                            <div className="font-heading text-2xl font-bold text-white">
                                {header.brand_text || venueSummary?.name || 'Mystic Falls'}
                            </div>
                            <p className="max-w-md text-sm text-stone-400 leading-relaxed">
                                {footer.tagline ||
                                    'A tranquil architectural venue crafted for timeless weddings, community gatherings, and milestone celebrations.'}
                            </p>
                            <div className="pt-2 space-y-1.5 text-xs text-stone-400">
                                {(footer.contact_address || venueSummary?.address) && (
                                    <div className="flex items-start gap-2">
                                        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
                                        <span>{footer.contact_address || venueSummary?.address}</span>
                                    </div>
                                )}
                                {(footer.contact_phone || venueSummary?.phone) && (
                                    <div className="flex items-center gap-2">
                                        <Phone className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                        <span>{footer.contact_phone || venueSummary?.phone}</span>
                                    </div>
                                )}
                                {(footer.contact_email || venueSummary?.email) && (
                                    <div className="flex items-center gap-2">
                                        <Mail className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                        <span>{footer.contact_email || venueSummary?.email}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {(footer.columns || []).map((col, idx) => (
                            <div key={idx}>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                                    {col.title}
                                </h3>
                                <ul className="mt-3 space-y-2 text-sm">
                                    {(col.links || []).map((lnk, lIdx) => (
                                        <li key={lIdx}>
                                            <Link href={lnk.href} className="text-stone-300 hover:text-white transition">
                                                {lnk.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 border-t border-emerald-950 pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-stone-400">
                        <div>{footer.copyright_text || `© ${new Date().getFullYear()} Mystic Falls. All rights reserved.`}</div>
                        <div className="flex flex-wrap items-center gap-4">
                            {(footer.social_links || []).map((soc, idx) => (
                                <a
                                    key={idx}
                                    href={soc.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-white transition"
                                >
                                    {soc.label}
                                </a>
                            ))}
                            <Link href={route('admin.login')} className="text-stone-500 hover:text-stone-300">
                                Staff Sign In
                            </Link>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
