<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DecorationPackage;
use App\Models\MediaItem;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DecorationPackageController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->string('search'));
        $status = trim((string) $request->string('status'));

        $packages = DecorationPackage::query()
            ->when($search !== '', fn ($q) => $q->where('name', 'like', "%{$search}%"))
            ->when($status === 'published', fn ($q) => $q->where('is_published', true)->where('is_active', true))
            ->when($status === 'draft', fn ($q) => $q->where('is_published', false))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->get()
            ->map(fn (DecorationPackage $pkg) => [
                'id' => $pkg->id,
                'name' => $pkg->name,
                'slug' => $pkg->slug,
                'description' => $pkg->description,
                'included_services' => $pkg->included_services ?? [],
                'price_poisha' => $pkg->price_poisha,
                'price_bdt' => Money::poishaToBdtInput($pkg->price_poisha),
                'price_formatted' => Money::formatBdt($pkg->price_poisha),
                'primary_media_id' => $pkg->primary_media_id,
                'gallery_media_ids' => $pkg->gallery_media_ids ?? [],
                'is_published' => $pkg->is_published,
                'is_active' => $pkg->is_active,
                'sort_order' => $pkg->sort_order,
            ]);

        $mediaOptions = Schema::hasTable('media_items')
            ? MediaItem::query()
                ->where('media_type', 'image')
                ->orderByDesc('id')
                ->limit(100)
                ->get(['id', 'title', 'path', 'external_url'])
                ->map(fn (MediaItem $m) => [
                    'id' => $m->id,
                    'title' => $m->title,
                    'url' => $m->path ? '/storage/' . ltrim($m->path, '/') : $m->external_url,
                ])
            : [];

        return Inertia::render('Admin/Decoration/Index', [
            'packages' => $packages,
            'mediaOptions' => $mediaOptions,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validatePackage($request);

        DecorationPackage::create([
            'name' => $validated['name'],
            'slug' => $this->uniqueSlug($validated['name']),
            'description' => $validated['description'] ?? null,
            'included_services' => array_values(array_filter(array_map('trim', $validated['included_services'] ?? []))),
            'price_poisha' => Money::bdtToPoisha($validated['price_bdt']),
            'primary_media_id' => $validated['primary_media_id'] ?: null,
            'gallery_media_ids' => array_values(array_map('intval', $validated['gallery_media_ids'] ?? [])),
            'is_published' => (bool) ($validated['is_published'] ?? true),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ]);

        return back()->with('success', 'Decoration package created.');
    }

    public function update(Request $request, DecorationPackage $decorationPackage): RedirectResponse
    {
        $validated = $this->validatePackage($request);

        $decorationPackage->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'included_services' => array_values(array_filter(array_map('trim', $validated['included_services'] ?? []))),
            'price_poisha' => Money::bdtToPoisha($validated['price_bdt']),
            'primary_media_id' => $validated['primary_media_id'] ?: null,
            'gallery_media_ids' => array_values(array_map('intval', $validated['gallery_media_ids'] ?? [])),
            'is_published' => (bool) ($validated['is_published'] ?? true),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ]);

        return back()->with('success', 'Decoration package updated (existing bookings retain their saved prices).');
    }

    public function toggleStatus(Request $request, DecorationPackage $decorationPackage): RedirectResponse
    {
        $field = $request->input('field') === 'is_published' ? 'is_published' : 'is_active';
        $decorationPackage->update([$field => ! $decorationPackage->{$field}]);

        return back()->with('success', 'Decoration package status updated.');
    }

    public function destroy(DecorationPackage $decorationPackage): RedirectResponse
    {
        $decorationPackage->delete();

        return back()->with('success', 'Decoration package deleted.');
    }

    private function validatePackage(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'included_services' => ['nullable', 'array'],
            'included_services.*' => ['string', 'max:200'],
            'price_bdt' => ['required', 'numeric', 'min:0'],
            'primary_media_id' => ['nullable', 'integer', 'exists:media_items,id'],
            'gallery_media_ids' => ['nullable', 'array'],
            'gallery_media_ids.*' => ['integer', 'exists:media_items,id'],
            'is_published' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'decoration-package';
        $slug = $base;
        $i = 1;
        while (DecorationPackage::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
