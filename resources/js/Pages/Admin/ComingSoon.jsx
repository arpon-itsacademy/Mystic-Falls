import React from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function ComingSoon({ module, phase }) {
    return (
        <AdminLayout title={module}>
            <Head title={module} />
            <div className="rounded-xl border border-stone-200 bg-white p-8 text-center">
                <div className="text-sm font-semibold uppercase tracking-wider text-amber-700">{phase}</div>
                <h2 className="mt-1 text-xl font-semibold text-stone-900">{module}</h2>
                <p className="mt-2 text-sm text-stone-500">
                    This workspace module is scheduled for implementation in {phase}.
                </p>
            </div>
        </AdminLayout>
    );
}
