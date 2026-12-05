import React, { useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    LayoutDashboard,
    CalendarCheck,
    CalendarClock,
    BadgePercent,
    Sparkles,
    UtensilsCrossed,
    Image as ImageIcon,
    FileText,
    Palette,
    MessageSquare,
    Users,
    Settings,
    ExternalLink,
    LogOut,
    Menu,
    X,
    CheckCircle2,
    AlertTriangle,
    Shield,
} from 'lucide-react';

export default function AdminLayout({ title, children, actions = null }) {
    const { auth, flash, adminStats, venueSummary } = usePage().props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const currentUrl = typeof window !== 'undefined' ? window.location.pathname : '';

    const isAdmin = Boolean(auth?.user?.is_administrator);
    const pendingCount = adminStats?.pendingBookingsCount ?? 0;

    const navGroups = [
        {
            items: [
                {
                    label: 'Dashboard',
                    href: route('admin.dashboard'),
                    icon: LayoutDashboard,
                    match: (p) => p === '/admin',
                },
                {
                    label: 'Bookings',
                    href: route('admin.bookings.index'),
                    icon: CalendarCheck,
                    badge: pendingCount > 0 ? pendingCount : null,
                    match: (p) => p.startsWith('/admin/bookings'),
                },
                {
                    label: 'Calendar & Slots',
                    href: route('admin.slots.index'),
                    icon: CalendarClock,
                    match: (p) => p.startsWith('/admin/calendar-slots'),
                },
                {
                    label: 'Pricing Rules',
                    href: route('admin.pricing.index'),
                    icon: BadgePercent,
                    match: (p) => p.startsWith('/admin/pricing-rules'),
                },
            ],
        },
        {
            label: 'Offerings',
            items: [
                {
                    label: 'Decoration Packages',
                    href: route('admin.decoration.index'),
                    icon: Sparkles,
                    match: (p) => p.startsWith('/admin/decoration-packages'),
                },
                {
                    label: 'Catering Menus',
                    href: route('admin.catering.index'),
                    icon: UtensilsCrossed,
                    match: (p) => p.startsWith('/admin/catering-menus'),
                },
            ],
        },
        {
            label: 'Content & Site',
            items: [
                {
                    label: 'Media',
                    href: route('admin.media.index'),
                    icon: ImageIcon,
                    match: (p) => p.startsWith('/admin/media'),
                },
                {
                    label: 'Pages',
                    href: route('admin.pages.index'),
                    icon: FileText,
                    match: (p) => p.startsWith('/admin/pages'),
                },
                {
                    label: 'Appearance',
                    href: route('admin.appearance.edit'),
                    icon: Palette,
                    match: (p) => p.startsWith('/admin/appearance'),
                },
            ],
        },
        ...(isAdmin
            ? [
                  {
                      label: 'Administration',
                      items: [
                          {
                              label: 'SMS Configuration',
                              href: route('admin.sms.edit'),
                              icon: MessageSquare,
                              match: (p) => p.startsWith('/admin/sms-configuration'),
                          },
                          {
                              label: 'Users',
                              href: route('admin.users.index'),
                              icon: Users,
                              match: (p) => p.startsWith('/admin/users'),
                          },
                          {
                              label: 'Settings',
                              href: route('admin.settings.edit'),
                              icon: Settings,
                              match: (p) => p.startsWith('/admin/settings'),
                          },
                      ],
                  },
              ]
            : []),
    ];

    const handleLogout = (e) => {
        e.preventDefault();
        router.post(route('admin.logout'));
    };

    const SidebarContent = () => (
        <div className="flex h-full flex-col bg-[#16231c] text-stone-200 select-none">
            <div className="flex h-14 items-center gap-3 border-b border-emerald-950/70 px-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600/20 text-amber-400 font-heading text-lg font-bold border border-amber-500/30">
                    M
                </div>
                <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-white tracking-wide">
                        {venueSummary?.name || 'Mystic Falls'}
                    </div>
                    <div className="text-[11px] text-emerald-300/80">Venue Console</div>
                </div>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="lg:hidden rounded p-1 text-stone-400 hover:text-white"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
                {navGroups.map((group, idx) => (
                    <div key={idx}>
                        {group.label && (
                            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/50">
                                {group.label}
                            </div>
                        )}
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = item.match(currentUrl);
                                return (
                                    <li key={item.label}>
                                        <Link
                                            href={item.href}
                                            onClick={() => setSidebarOpen(false)}
                                            className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                                                active
                                                    ? 'bg-emerald-800/80 text-white shadow-sm border-l-2 border-amber-400'
                                                    : 'text-stone-300 hover:bg-emerald-900/40 hover:text-white'
                                            }`}
                                        >
                                            <Icon
                                                className={`h-4 w-4 shrink-0 ${
                                                    active ? 'text-amber-400' : 'text-stone-400 group-hover:text-emerald-200'
                                                }`}
                                            />
                                            <span className="flex-1 truncate">{item.label}</span>
                                            {item.badge != null && (
                                                <span className="inline-flex items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-stone-950">
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="border-t border-emerald-950/70 p-3 text-xs text-stone-400">
                <div className="flex items-center gap-2">
                    <Shield className="h-3.5 w-3.5 text-amber-400" />
                    <span className="truncate font-medium text-stone-200">{auth?.user?.name}</span>
                </div>
                <div className="mt-0.5 pl-5 text-[11px] text-emerald-300/70">
                    {isAdmin ? 'Administrator' : 'Booking Manager'}
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col">
            {/* WordPress-style Top Admin Bar */}
            <header className="sticky top-0 z-30 flex h-11 items-center justify-between bg-[#101914] px-3 text-xs text-stone-200 border-b border-emerald-950">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        className="lg:hidden rounded p-1 text-stone-300 hover:bg-emerald-900/40 hover:text-white"
                        aria-label="Open navigation"
                    >
                        <Menu className="h-4 w-4" />
                    </button>
                    <Link
                        href={route('home')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium text-stone-200 hover:bg-emerald-900/50 hover:text-white transition"
                    >
                        <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
                        <span>Visit Public Site</span>
                    </Link>
                    {pendingCount > 0 && (
                        <Link
                            href={route('admin.bookings.index')}
                            className="hidden sm:inline-flex items-center gap-1.5 rounded bg-amber-500/15 px-2 py-0.5 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30"
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                            <span>{pendingCount} Pending Request{pendingCount === 1 ? '' : 's'}</span>
                        </Link>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <span className="hidden sm:inline text-stone-400">
                        Asia/Dhaka • BDT (৳)
                    </span>
                    <span className="rounded bg-emerald-900/60 px-2 py-0.5 text-[11px] text-emerald-200 border border-emerald-800/60">
                        {auth?.user?.email}
                    </span>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-stone-300 hover:bg-red-950/60 hover:text-red-200 transition"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Log out</span>
                    </button>
                </div>
            </header>

            <div className="flex flex-1">
                {/* Desktop Sidebar */}
                <aside className="hidden lg:block w-60 shrink-0 border-r border-stone-200">
                    <div className="sticky top-11 h-[calc(100vh-2.75rem)]">
                        <SidebarContent />
                    </div>
                </aside>

                {/* Mobile Drawer */}
                {sidebarOpen && (
                    <div className="fixed inset-0 z-50 flex lg:hidden">
                        <div
                            className="fixed inset-0 bg-black/50"
                            onClick={() => setSidebarOpen(false)}
                        />
                        <div className="relative z-10 w-64 max-w-[80vw]">
                            <SidebarContent />
                        </div>
                    </div>
                )}

                {/* Main Content Area */}
                <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
                    <div className="mx-auto max-w-7xl">
                        {(title || actions) && (
                            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    {title && (
                                        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
                                            {title}
                                        </h1>
                                    )}
                                </div>
                                {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                            </div>
                        )}

                        {flash?.success && (
                            <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-xs">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                <span>{flash.success}</span>
                            </div>
                        )}

                        {flash?.error && (
                            <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 shadow-xs">
                                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                                <span>{flash.error}</span>
                            </div>
                        )}

                        {flash?.warning && (
                            <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-xs">
                                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                                <span>{flash.warning}</span>
                            </div>
                        )}

                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
