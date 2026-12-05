import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Plus, Trash2, Pencil } from 'lucide-react';

export default function Index({ categories, items, menus, extras }) {
    const [tab, setTab] = useState('menus'); // menus | items | categories | extras
    const [editingMenu, setEditingMenu] = useState(null);
    const [editingItem, setEditingItem] = useState(null);

    const catForm = useForm({ name: '', description: '', sort_order: 0, is_active: true });

    const itemForm = useForm({
        catering_category_id: categories[0]?.id ? String(categories[0].id) : '',
        name: '',
        description: '',
        price_per_person_bdt: '',
        allow_custom_selection: true,
        is_active: true,
        sort_order: 0,
        tiers: [],
    });

    const menuForm = useForm({
        name: '',
        description: '',
        base_price_per_person_bdt: '',
        is_published: true,
        is_active: true,
        sort_order: 0,
        tiers: [],
        menu_items: [],
    });

    const extraForm = useForm({
        name: '',
        description: '',
        pricing_type: 'fixed',
        amount_bdt: '0',
        percentage_bps: 0,
        is_optional: true,
        is_discount: false,
        is_active: true,
    });

    const addTier = (formObj) => {
        formObj.setData('tiers', [
            ...formObj.data.tiers,
            { min_guests: '100', max_guests: '250', price_per_person_bdt: '' },
        ]);
    };

    const toggleMenuItem = (itemId, inclusionType) => {
        const existing = menuForm.data.menu_items.find((mi) => Number(mi.catering_item_id) === Number(itemId));
        if (existing) {
            if (existing.inclusion_type === inclusionType) {
                menuForm.setData(
                    'menu_items',
                    menuForm.data.menu_items.filter((mi) => Number(mi.catering_item_id) !== Number(itemId))
                );
            } else {
                menuForm.setData(
                    'menu_items',
                    menuForm.data.menu_items.map((mi) =>
                        Number(mi.catering_item_id) === Number(itemId)
                            ? { ...mi, inclusion_type: inclusionType }
                            : mi
                    )
                );
            }
        } else {
            menuForm.setData('menu_items', [
                ...menuForm.data.menu_items,
                { catering_item_id: itemId, inclusion_type: inclusionType, addon_price_per_person_bdt: '' },
            ]);
        }
    };

    const startEditMenu = (menu) => {
        setEditingMenu(menu);
        menuForm.setData({
            name: menu.name,
            description: menu.description || '',
            base_price_per_person_bdt: menu.base_price_per_person_bdt,
            is_published: Boolean(menu.is_published),
            is_active: Boolean(menu.is_active),
            sort_order: menu.sort_order ?? 0,
            tiers: menu.tiers.map((t) => ({
                min_guests: String(t.min_guests),
                max_guests: t.max_guests !== null ? String(t.max_guests) : '',
                price_per_person_bdt: t.price_per_person_bdt,
            })),
            menu_items: menu.menu_items.map((mi) => ({
                catering_item_id: mi.catering_item_id,
                inclusion_type: mi.inclusion_type,
                addon_price_per_person_bdt: mi.addon_price_per_person_bdt || '',
            })),
        });
    };

    const startEditItem = (item) => {
        setEditingItem(item);
        itemForm.setData({
            catering_category_id: String(item.catering_category_id),
            name: item.name,
            description: item.description || '',
            price_per_person_bdt: item.price_per_person_bdt,
            allow_custom_selection: Boolean(item.allow_custom_selection),
            is_active: Boolean(item.is_active),
            sort_order: item.sort_order ?? 0,
            tiers: item.tiers.map((t) => ({
                min_guests: String(t.min_guests),
                max_guests: t.max_guests !== null ? String(t.max_guests) : '',
                price_per_person_bdt: t.price_per_person_bdt,
            })),
        });
    };

    return (
        <AdminLayout
            title="Catering Menus & Extras"
            actions={
                <div className="flex flex-wrap gap-2">
                    {[
                        ['menus', `Preset Menus (${menus.length})`],
                        ['items', `Menu Items (${items.length})`],
                        ['categories', `Categories (${categories.length})`],
                        ['extras', `Optional Extras & Fees (${extras.length})`],
                    ].map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            className={`rounded-lg px-3.5 py-2 text-sm font-medium border ${
                                tab === key
                                    ? 'bg-emerald-900 text-white border-emerald-900'
                                    : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            }
        >
            <Head title="Catering Menus" />

            {tab === 'menus' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-4">
                        {menus.length === 0 ? (
                            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
                                No preset catering menus yet.
                            </div>
                        ) : (
                            menus.map((menu) => (
                                <div key={menu.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-base font-semibold text-stone-900">{menu.name}</h3>
                                                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                                                    {menu.base_price_formatted} / person
                                                </span>
                                            </div>
                                            {menu.description && (
                                                <p className="mt-1 text-xs text-stone-600">{menu.description}</p>
                                            )}
                                        </div>
                                        <div className="flex gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => startEditMenu(menu)}
                                                className="rounded border border-stone-300 px-2.5 py-1 text-xs text-stone-700"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Delete preset menu "${menu.name}"?`)) {
                                                        router.delete(route('admin.catering.menus.destroy', menu.id));
                                                    }
                                                }}
                                                className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-700"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    {menu.tiers.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {menu.tiers.map((t, i) => (
                                                <span key={i} className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs text-amber-900">
                                                    {t.min_guests}–{t.max_guests ?? '∞'} guests: ৳{t.price_per_person_bdt}/person
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                        <div>
                                            <div className="font-semibold text-stone-700 mb-1">Included Items (no extra charge)</div>
                                            <ul className="list-disc pl-4 text-stone-600 space-y-0.5">
                                                {menu.menu_items.filter((m) => m.inclusion_type === 'included').map((m) => (
                                                    <li key={m.catering_item_id}>{m.item_name}</li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div>
                                            <div className="font-semibold text-stone-700 mb-1">Optional Add-ons</div>
                                            <ul className="list-disc pl-4 text-stone-600 space-y-0.5">
                                                {menu.menu_items.filter((m) => m.inclusion_type === 'addon').map((m) => (
                                                    <li key={m.catering_item_id}>
                                                        {m.item_name}{' '}
                                                        {m.addon_price_per_person_bdt && `(+৳${m.addon_price_per_person_bdt}/person)`}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Menu Builder Form */}
                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h2 className="text-base font-semibold text-stone-900">
                            {editingMenu ? `Edit: ${editingMenu.name}` : 'New Preset Menu'}
                        </h2>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (editingMenu) {
                                    menuForm.put(route('admin.catering.menus.update', editingMenu.id), {
                                        onSuccess: () => {
                                            setEditingMenu(null);
                                            menuForm.reset();
                                        },
                                    });
                                } else {
                                    menuForm.post(route('admin.catering.menus.store'), {
                                        onSuccess: () => menuForm.reset(),
                                    });
                                }
                            }}
                            className="mt-4 space-y-3"
                        >
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Menu Name</label>
                                <input
                                    type="text"
                                    required
                                    value={menuForm.data.name}
                                    onChange={(e) => menuForm.setData('name', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Base Price Per Person (BDT)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={menuForm.data.base_price_per_person_bdt}
                                    onChange={(e) => menuForm.setData('base_price_per_person_bdt', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Description</label>
                                <textarea
                                    rows={2}
                                    value={menuForm.data.description}
                                    onChange={(e) => menuForm.setData('description', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>

                            {/* Guest Tiers */}
                            <div className="border-t border-stone-200 pt-2">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-semibold text-stone-700">Guest-Count Tiers</span>
                                    <button
                                        type="button"
                                        onClick={() => addTier(menuForm)}
                                        className="text-xs font-semibold text-emerald-800 hover:underline"
                                    >
                                        + Add Tier
                                    </button>
                                </div>
                                {menuForm.errors.tiers && (
                                    <p className="text-xs text-red-600 mb-1">{menuForm.errors.tiers}</p>
                                )}
                                <div className="space-y-2">
                                    {menuForm.data.tiers.map((tier, idx) => (
                                        <div key={idx} className="grid grid-cols-4 gap-1.5 items-center">
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="Min"
                                                value={tier.min_guests}
                                                onChange={(e) => {
                                                    const copy = [...menuForm.data.tiers];
                                                    copy[idx] = { ...copy[idx], min_guests: e.target.value };
                                                    menuForm.setData('tiers', copy);
                                                }}
                                                className="rounded border border-stone-300 px-2 py-1 text-xs"
                                            />
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="Max (opt)"
                                                value={tier.max_guests}
                                                onChange={(e) => {
                                                    const copy = [...menuForm.data.tiers];
                                                    copy[idx] = { ...copy[idx], max_guests: e.target.value };
                                                    menuForm.setData('tiers', copy);
                                                }}
                                                className="rounded border border-stone-300 px-2 py-1 text-xs"
                                            />
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="BDT/head"
                                                value={tier.price_per_person_bdt}
                                                onChange={(e) => {
                                                    const copy = [...menuForm.data.tiers];
                                                    copy[idx] = { ...copy[idx], price_per_person_bdt: e.target.value };
                                                    menuForm.setData('tiers', copy);
                                                }}
                                                className="rounded border border-stone-300 px-2 py-1 text-xs"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    menuForm.setData(
                                                        'tiers',
                                                        menuForm.data.tiers.filter((_, i) => i !== idx)
                                                    )
                                                }
                                                className="rounded border border-red-200 px-2 py-1 text-xs text-red-600"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Included vs Addon Items */}
                            <div className="border-t border-stone-200 pt-2">
                                <div className="text-xs font-semibold text-stone-700 mb-1.5">
                                    Menu Items (Included vs Add-on)
                                </div>
                                <div className="max-h-48 overflow-y-auto space-y-1.5 border border-stone-200 rounded-lg p-2">
                                    {items.map((item) => {
                                        const sel = menuForm.data.menu_items.find(
                                            (mi) => Number(mi.catering_item_id) === Number(item.id)
                                        );
                                        return (
                                            <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                                                <span className="truncate font-medium text-stone-800">{item.name}</span>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleMenuItem(item.id, 'included')}
                                                        className={`rounded px-2 py-0.5 text-[11px] border ${
                                                            sel?.inclusion_type === 'included'
                                                                ? 'bg-emerald-800 text-white border-emerald-800'
                                                                : 'bg-white text-stone-600 border-stone-300'
                                                        }`}
                                                    >
                                                        Included
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleMenuItem(item.id, 'addon')}
                                                        className={`rounded px-2 py-0.5 text-[11px] border ${
                                                            sel?.inclusion_type === 'addon'
                                                                ? 'bg-amber-600 text-white border-amber-600'
                                                                : 'bg-white text-stone-600 border-stone-300'
                                                        }`}
                                                    >
                                                        Add-on
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="submit"
                                    disabled={menuForm.processing}
                                    className="flex-1 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    {editingMenu ? 'Update Menu' : 'Create Preset Menu'}
                                </button>
                                {editingMenu && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingMenu(null);
                                            menuForm.reset();
                                        }}
                                        className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {tab === 'items' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
                        <table className="min-w-full divide-y divide-stone-200 text-sm">
                            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                                <tr>
                                    <th className="px-4 py-3">Item</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Price / Person</th>
                                    <th className="px-4 py-3">Custom Select</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-stone-900">{item.name}</div>
                                            {item.tiers.length > 0 && (
                                                <div className="text-[11px] text-amber-800">
                                                    {item.tiers.length} guest tier(s) configured
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-stone-600">{item.category_name}</td>
                                        <td className="px-4 py-3 font-semibold">{item.price_formatted}</td>
                                        <td className="px-4 py-3 text-xs">{item.allow_custom_selection ? 'Yes' : 'Preset only'}</td>
                                        <td className="px-4 py-3 text-right space-x-2">
                                            <button
                                                type="button"
                                                onClick={() => startEditItem(item)}
                                                className="text-xs font-medium text-emerald-800 hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Delete "${item.name}"?`)) {
                                                        router.delete(route('admin.catering.items.destroy', item.id));
                                                    }
                                                }}
                                                className="text-xs font-medium text-red-700 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h2 className="text-base font-semibold text-stone-900">
                            {editingItem ? `Edit: ${editingItem.name}` : 'New Catering Item'}
                        </h2>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (editingItem) {
                                    itemForm.put(route('admin.catering.items.update', editingItem.id), {
                                        onSuccess: () => {
                                            setEditingItem(null);
                                            itemForm.reset();
                                        },
                                    });
                                } else {
                                    itemForm.post(route('admin.catering.items.store'), {
                                        onSuccess: () => itemForm.reset(),
                                    });
                                }
                            }}
                            className="mt-4 space-y-3"
                        >
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Category</label>
                                <select
                                    required
                                    value={itemForm.data.catering_category_id}
                                    onChange={(e) => itemForm.setData('catering_category_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                >
                                    <option value="">Select category...</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Item Name</label>
                                <input
                                    type="text"
                                    required
                                    value={itemForm.data.name}
                                    onChange={(e) => itemForm.setData('name', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-700">Base Price / Person (BDT)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={itemForm.data.price_per_person_bdt}
                                    onChange={(e) => itemForm.setData('price_per_person_bdt', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            </div>
                            <label className="flex items-center gap-2 text-xs text-stone-700">
                                <input
                                    type="checkbox"
                                    checked={itemForm.data.allow_custom_selection}
                                    onChange={(e) => itemForm.setData('allow_custom_selection', e.target.checked)}
                                />
                                <span>Allow in custom menu selections</span>
                            </label>
                            <div className="border-t border-stone-200 pt-2">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-semibold text-stone-700">Guest Tiers (Optional)</span>
                                    <button
                                        type="button"
                                        onClick={() => addTier(itemForm)}
                                        className="text-xs font-semibold text-emerald-800 hover:underline"
                                    >
                                        + Add Tier
                                    </button>
                                </div>
                                {itemForm.errors.tiers && (
                                    <p className="text-xs text-red-600 mb-1">{itemForm.errors.tiers}</p>
                                )}
                                <div className="space-y-1.5">
                                    {itemForm.data.tiers.map((tier, idx) => (
                                        <div key={idx} className="grid grid-cols-4 gap-1.5">
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="Min"
                                                value={tier.min_guests}
                                                onChange={(e) => {
                                                    const copy = [...itemForm.data.tiers];
                                                    copy[idx] = { ...copy[idx], min_guests: e.target.value };
                                                    itemForm.setData('tiers', copy);
                                                }}
                                                className="rounded border border-stone-300 px-2 py-1 text-xs"
                                            />
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="Max"
                                                value={tier.max_guests}
                                                onChange={(e) => {
                                                    const copy = [...itemForm.data.tiers];
                                                    copy[idx] = { ...copy[idx], max_guests: e.target.value };
                                                    itemForm.setData('tiers', copy);
                                                }}
                                                className="rounded border border-stone-300 px-2 py-1 text-xs"
                                            />
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="BDT"
                                                value={tier.price_per_person_bdt}
                                                onChange={(e) => {
                                                    const copy = [...itemForm.data.tiers];
                                                    copy[idx] = { ...copy[idx], price_per_person_bdt: e.target.value };
                                                    itemForm.setData('tiers', copy);
                                                }}
                                                className="rounded border border-stone-300 px-2 py-1 text-xs"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    itemForm.setData(
                                                        'tiers',
                                                        itemForm.data.tiers.filter((_, i) => i !== idx)
                                                    )
                                                }
                                                className="rounded border border-red-200 px-2 py-1 text-xs text-red-600"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={itemForm.processing}
                                className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                {editingItem ? 'Update Item' : 'Create Item'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {tab === 'categories' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs divide-y divide-stone-100">
                        {categories.map((c) => (
                            <div key={c.id} className="p-4 flex items-center justify-between">
                                <div>
                                    <div className="font-medium text-stone-900">{c.name}</div>
                                    {c.description && <div className="text-xs text-stone-500">{c.description}</div>}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (window.confirm(`Delete category "${c.name}" and its items?`)) {
                                            router.delete(route('admin.catering.categories.destroy', c.id));
                                        }
                                    }}
                                    className="text-xs text-red-700 hover:underline"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                            <Plus className="h-4 w-4 text-emerald-800" />
                            <span>New Category</span>
                        </h3>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                catForm.post(route('admin.catering.categories.store'), {
                                    onSuccess: () => catForm.reset(),
                                });
                            }}
                            className="mt-4 space-y-3"
                        >
                            <input
                                type="text"
                                required
                                placeholder="e.g. Main Course"
                                value={catForm.data.name}
                                onChange={(e) => catForm.setData('name', e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <textarea
                                rows={2}
                                placeholder="Description (optional)"
                                value={catForm.data.description}
                                onChange={(e) => catForm.setData('description', e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <button
                                type="submit"
                                className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white"
                            >
                                Create Category
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {tab === 'extras' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white shadow-xs divide-y divide-stone-100">
                        {extras.map((ex) => (
                            <div key={ex.id} className="p-4 flex items-center justify-between">
                                <div>
                                    <div className="font-medium text-stone-900">
                                        {ex.name}{' '}
                                        <span className="text-xs font-normal text-stone-500">
                                            ({ex.is_discount ? 'Discount' : ex.is_optional ? 'Optional Extra' : 'Mandatory Fee'})
                                        </span>
                                    </div>
                                    <div className="text-xs text-stone-500">
                                        {ex.pricing_type === 'percentage_of_subtotal'
                                            ? `${(ex.percentage_bps / 100).toFixed(2)}% of subtotal`
                                            : `৳${ex.amount_bdt} (${ex.pricing_type})`}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => router.delete(route('admin.catering.extras.destroy', ex.id))}
                                    className="text-xs text-red-700 hover:underline"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                        <h3 className="text-base font-semibold text-stone-900">New Extra / Fee / Discount</h3>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                extraForm.post(route('admin.catering.extras.store'), {
                                    onSuccess: () => extraForm.reset(),
                                });
                            }}
                            className="mt-4 space-y-3"
                        >
                            <input
                                type="text"
                                required
                                placeholder="e.g. Sound & LED Stage"
                                value={extraForm.data.name}
                                onChange={(e) => extraForm.setData('name', e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <select
                                value={extraForm.data.pricing_type}
                                onChange={(e) => extraForm.setData('pricing_type', e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            >
                                <option value="fixed">Fixed Amount (BDT)</option>
                                <option value="per_guest">Per Guest (BDT)</option>
                                <option value="percentage_of_subtotal">Percentage of Subtotal (basis points)</option>
                            </select>
                            {extraForm.data.pricing_type === 'percentage_of_subtotal' ? (
                                <input
                                    type="number"
                                    min="0"
                                    max="10000"
                                    placeholder="Basis points (500 = 5%)"
                                    value={extraForm.data.percentage_bps}
                                    onChange={(e) => extraForm.setData('percentage_bps', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            ) : (
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="Amount (BDT)"
                                    value={extraForm.data.amount_bdt}
                                    onChange={(e) => extraForm.setData('amount_bdt', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                            )}
                            <label className="flex items-center gap-2 text-xs text-stone-700">
                                <input
                                    type="checkbox"
                                    checked={extraForm.data.is_optional}
                                    onChange={(e) => extraForm.setData('is_optional', e.target.checked)}
                                />
                                <span>Optional customer add-on</span>
                            </label>
                            <label className="flex items-center gap-2 text-xs text-stone-700">
                                <input
                                    type="checkbox"
                                    checked={extraForm.data.is_discount}
                                    onChange={(e) => extraForm.setData('is_discount', e.target.checked)}
                                />
                                <span>Discount (subtracts from total)</span>
                            </label>
                            <button
                                type="submit"
                                className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white"
                            >
                                Add Extra / Rule
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
