import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Lock, Mail, ArrowLeft } from 'lucide-react';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('admin.login.store'));
    };

    return (
        <div className="min-h-screen bg-[#111d17] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
            <Head title="Admin Sign In" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 font-heading text-2xl font-bold text-amber-400">
                    M
                </div>
                <h1 className="mt-4 font-heading text-3xl font-semibold text-white tracking-wide">
                    Mystic Falls Console
                </h1>
                <p className="mt-1.5 text-sm text-emerald-200/75">
                    Sign in to manage bookings, availability, packages, and site content
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="rounded-xl bg-white px-6 py-8 shadow-2xl border border-stone-200 sm:px-10">
                    <form className="space-y-5" onSubmit={submit}>
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-stone-700">
                                Email Address
                            </label>
                            <div className="relative mt-1.5">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                                <input
                                    id="email"
                                    type="email"
                                    required
                                    autoFocus
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="block w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                                    placeholder="admin@mysticfalls.local"
                                />
                            </div>
                            {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-stone-700">
                                Password
                            </label>
                            <div className="relative mt-1.5">
                                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                                <input
                                    id="password"
                                    type="password"
                                    required
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="block w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                                />
                            </div>
                            {errors.password && <p className="mt-1.5 text-xs text-red-600">{errors.password}</p>}
                        </div>

                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 text-sm text-stone-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
                                />
                                <span>Keep me signed in</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2 disabled:opacity-60 transition"
                        >
                            {processing ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    <div className="mt-6 border-t border-stone-200 pt-5 text-center">
                        <Link
                            href={route('home')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-emerald-800"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Return to Mystic Falls public website</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
