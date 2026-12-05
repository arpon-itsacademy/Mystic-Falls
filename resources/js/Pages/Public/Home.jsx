import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { CalendarCheck, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Home({ venue }) {
    return (
        <div className="min-h-screen bg-[#fafaf8] text-stone-900 flex flex-col">
            <Head title={venue?.name || 'Mystic Falls'} />
            <header className="border-b border-stone-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link href={route('home')} className="font-heading text-2xl font-bold text-emerald-950">
                        {venue?.name || 'Mystic Falls'}
                    </Link>
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('admin.dashboard')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                        >
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-800" />
                            <span>Admin Console</span>
                        </Link>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center px-4 py-20">
                <div className="max-w-2xl text-center">
                    {venue?.is_demo_content && (
                        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 border border-amber-200 mb-4">
                            Demo Content — Venue Profile Active
                        </span>
                    )}
                    <h1 className="font-heading text-4xl sm:text-5xl font-bold text-emerald-950 leading-tight">
                        {venue?.name || 'Mystic Falls'}
                    </h1>
                    <p className="mt-4 text-base sm:text-lg text-stone-600">{venue?.tagline}</p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <Link
                            href={route('admin.dashboard')}
                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                        >
                            <CalendarCheck className="h-4 w-4" />
                            <span>Open Admin Console</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
