import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { ArrowLeft } from 'lucide-react';

export default function Form({ editingUser, roles }) {
    const isEditing = Boolean(editingUser);

    const { data, setData, post, put, processing, errors } = useForm({
        name: editingUser?.name || '',
        email: editingUser?.email || '',
        password: '',
        role: editingUser?.role || 'booking_manager',
        is_active: editingUser ? Boolean(editingUser.is_active) : true,
    });

    const submit = (e) => {
        e.preventDefault();
        if (isEditing) {
            put(route('admin.users.update', editingUser.id));
        } else {
            post(route('admin.users.store'));
        }
    };

    return (
        <AdminLayout
            title={isEditing ? `Edit User: ${editingUser.name}` : 'Add New User'}
            actions={
                <Link
                    href={route('admin.users.index')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Users</span>
                </Link>
            }
        >
            <Head title={isEditing ? 'Edit User' : 'Add User'} />

            <form
                onSubmit={submit}
                className="max-w-2xl rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-5"
            >
                <div>
                    <label className="block text-sm font-medium text-stone-700">Full Name</label>
                    <input
                        type="text"
                        required
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium text-stone-700">Email Address</label>
                    <input
                        type="email"
                        required
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium text-stone-700">
                        Password {isEditing && <span className="font-normal text-stone-400">(leave blank to keep current)</span>}
                    </label>
                    <input
                        type="password"
                        required={!isEditing}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                    />
                    {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium text-stone-700">Role</label>
                    <select
                        value={data.role}
                        onChange={(e) => setData('role', e.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                    >
                        {Object.entries(roles).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <p className="mt-1 text-xs text-stone-500">
                        Administrators can manage credentials, SMS configuration, users, and global settings. Booking Managers operate bookings, slots, pricing, menus, and content.
                    </p>
                    {errors.role && <p className="mt-1 text-xs text-red-600">{errors.role}</p>}
                </div>

                <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={data.is_active}
                        onChange={(e) => setData('is_active', e.target.checked)}
                        className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Account active (can sign in to admin console)</span>
                </label>

                <div className="pt-2 flex items-center gap-3">
                    <button
                        type="submit"
                        disabled={processing}
                        className="rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {processing ? 'Saving...' : isEditing ? 'Update User' : 'Create User'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
