import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';

export default function Index({ users, filters, roles }) {
    const [search, setSearch] = useState(filters.search || '');
    const [role, setRole] = useState(filters.role || '');

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route('admin.users.index'), { search, role }, { preserveState: true, replace: true });
    };

    const handleDelete = (user) => {
        if (!window.confirm(`Delete user "${user.name}" (${user.email})?`)) return;
        router.delete(route('admin.users.destroy', user.id));
    };

    return (
        <AdminLayout
            title="Users"
            actions={
                <Link
                    href={route('admin.users.create')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                >
                    <Plus className="h-4 w-4" />
                    <span>Add New User</span>
                </Link>
            }
        >
            <Head title="Users" />

            <div className="rounded-xl border border-stone-200 bg-white shadow-xs">
                <form
                    onSubmit={applyFilters}
                    className="flex flex-col gap-3 border-b border-stone-200 p-4 sm:flex-row sm:items-center"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name or email..."
                            className="w-full rounded-lg border border-stone-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                        />
                    </div>
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                    >
                        <option value="">All Roles</option>
                        {Object.entries(roles).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <button
                        type="submit"
                        className="rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
                    >
                        Filter
                    </button>
                </form>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-stone-200 text-sm">
                        <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                            <tr>
                                <th className="px-4 py-3">User</th>
                                <th className="px-4 py-3">Role</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Last Login</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 bg-white">
                            {users.data.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center text-stone-500">
                                        No users matched your search.
                                    </td>
                                </tr>
                            ) : (
                                users.data.map((u) => (
                                    <tr key={u.id} className="hover:bg-stone-50/70">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-stone-900">{u.name}</div>
                                            <div className="text-xs text-stone-500">{u.email}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    u.role === 'administrator'
                                                        ? 'bg-emerald-100 text-emerald-900'
                                                        : 'bg-stone-100 text-stone-700'
                                                }`}
                                            >
                                                {u.role_label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    u.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-red-50 text-red-700 border border-red-200'
                                                }`}
                                            >
                                                {u.is_active ? 'Active' : 'Disabled'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-stone-500">
                                            {u.last_login_at || 'Never'}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <Link
                                                    href={route('admin.users.edit', u.id)}
                                                    className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    <span>Edit</span>
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(u)}
                                                    className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    <span>Delete</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
