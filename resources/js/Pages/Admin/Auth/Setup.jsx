import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ShieldCheck, Lock, Mail, User } from 'lucide-react';

export default function Setup() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('admin.setup.store'));
    };

    return (
        <div className="min-h-screen bg-[#111d17] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
            <Head title="Initial Administrator Setup" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                    <ShieldCheck className="h-6 w-6" />
                </div>
                <h1 className="mt-4 font-heading text-3xl font-semibold text-white tracking-wide">
                    Mystic Falls First-Time Setup
                </h1>
                <p className="mt-1.5 text-sm text-emerald-200/75">
                    Create your primary Administrator account to initialize the console
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="rounded-xl bg-white px-6 py-8 shadow-2xl border border-stone-200 sm:px-10">
                    <form className="space-y-4" onSubmit={submit}>
                        <div>
                            <label className="block text-sm font-medium text-stone-700">Full Name</label>
                            <div className="relative mt-1">
                                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                                <input
                                    type="text"
                                    required
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="block w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm"
                                />
                            </div>
                            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-stone-700">Administrator Email</label>
                            <div className="relative mt-1">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                                <input
                                    type="email"
                                    required
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="block w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm"
                                />
                            </div>
                            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-stone-700">Password (min 8 chars)</label>
                            <div className="relative mt-1">
                                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                                <input
                                    type="password"
                                    required
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="block w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm"
                                />
                            </div>
                            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-stone-700">Confirm Password</label>
                            <div className="relative mt-1">
                                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                                <input
                                    type="password"
                                    required
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    className="block w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                            {processing ? 'Creating Administrator...' : 'Create Administrator & Launch'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
