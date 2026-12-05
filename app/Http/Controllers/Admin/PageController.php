<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryAlbum;
use App\Models\MediaItem;
use App\Models\Page;
use App\Models\PageSection;
use App\Services\CmsContentService;
use App\Support\HtmlSanitizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function __construct(
        private readonly CmsContentService $cmsContentService
    ) {
    }

    public function index(Request $request): Response
    {
        $search = trim((string) $request->string('search'));
        $status = trim((string) $request->string('status'));

        $pages = Page::query()
            ->withCount('sections')
            ->when($search !== '', fn ($q) => $q->where('title', 'like', "%{$search}%")->orWhere('slug', 'like', "%{$search}%"))
            ->when(in_array($status, [Page::STATUS_DRAFT, Page::STATUS_PUBLISHED], true), fn ($q) => $q->where('status', $status))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return Inertia::render('Admin/Pages/Index', [
            'pages' => $pages,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180', 'alpha_dash', 'unique:pages,slug'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'status' => ['required', Rule::in([Page::STATUS_DRAFT, Page::STATUS_PUBLISHED])],
        ]);

        $slug = ! empty($validated['slug']) ? Str::slug($validated['slug']) : Str::slug($validated['title']);
        if ($slug === '') {
            $slug = 'page-' . time();
        }
        while (Page::query()->where('slug', $slug)->exists()) {
            $slug .= '-' . random_int(10, 99);
        }

        $page = Page::create([
            'title' => $validated['title'],
            'slug' => $slug,
            'page_type' => 'custom',
            'meta_title' => $validated['meta_title'] ?? null,
            'meta_description' => $validated['meta_description'] ?? null,
            'status' => $validated['status'],
            'sort_order' => (int) (Page::query()->max('sort_order') + 1),
            'published_at' => $validated['status'] === Page::STATUS_PUBLISHED ? now() : null,
        ]);

        return redirect()->route('admin.pages.edit', $page->id)->with('success', 'Page created. Add content blocks below.');
    }

    public function edit(Page $page): Response
    {
        $page->load(['sections' => fn ($q) => $q->orderBy('sort_order')->orderBy('id')]);

        return Inertia::render('Admin/Pages/Edit', [
            'page' => $page,
            'blockTypes' => PageSection::BLOCK_TYPES,
            'mediaItems' => MediaItem::query()->orderByDesc('id')->limit(150)->get(['id', 'title', 'media_type', 'path', 'external_url']),
            'albums' => GalleryAlbum::query()->orderBy('sort_order')->get(['id', 'title']),
        ]);
    }

    public function update(Request $request, Page $page): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['required', 'string', 'max:180', 'alpha_dash', Rule::unique('pages', 'slug')->ignore($page->id)],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'status' => ['required', Rule::in([Page::STATUS_DRAFT, Page::STATUS_PUBLISHED])],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $page->update([
            'title' => $validated['title'],
            'slug' => $page->page_type === 'system' ? $page->slug : Str::slug($validated['slug']),
            'meta_title' => $validated['meta_title'] ?? null,
            'meta_description' => $validated['meta_description'] ?? null,
            'status' => $validated['status'],
            'sort_order' => (int) ($validated['sort_order'] ?? $page->sort_order),
            'published_at' => $validated['status'] === Page::STATUS_PUBLISHED ? ($page->published_at ?? now()) : $page->published_at,
        ]);

        return back()->with('success', 'Page settings saved.');
    }

    public function destroy(Page $page): RedirectResponse
    {
        if ($page->page_type === 'system') {
            return back()->with('error', 'Core system pages cannot be deleted; set to draft or edit sections instead.');
        }

        $page->delete();

        return redirect()->route('admin.pages.index')->with('success', 'Page deleted.');
    }

    public function preview(Page $page): Response
    {
        return Inertia::render('Public/CmsPage', [
            ...$this->cmsContentService->buildPageProps($page),
            'isPreview' => true,
        ]);
    }

    public function storeSection(Request $request, Page $page): RedirectResponse
    {
        $validated = $request->validate([
            'block_type' => ['required', Rule::in(array_keys(PageSection::BLOCK_TYPES))],
            'title' => ['nullable', 'string', 'max:180'],
            'content_json' => ['nullable', 'array'],
            'is_visible' => ['boolean'],
        ]);

        $content = $this->sanitizeSectionContent($validated['block_type'], $validated['content_json'] ?? []);

        $page->sections()->create([
            'block_type' => $validated['block_type'],
            'title' => $validated['title'] ?: PageSection::BLOCK_TYPES[$validated['block_type']],
            'content_json' => $content,
            'settings_json' => [],
            'sort_order' => (int) ($page->sections()->max('sort_order') + 1),
            'is_visible' => (bool) ($validated['is_visible'] ?? true),
        ]);

        return back()->with('success', 'Content block added.');
    }

    public function updateSection(Request $request, PageSection $pageSection): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:180'],
            'content_json' => ['nullable', 'array'],
            'is_visible' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $content = $this->sanitizeSectionContent($pageSection->block_type, $validated['content_json'] ?? []);

        $pageSection->update([
            'title' => $validated['title'] ?? $pageSection->title,
            'content_json' => $content,
            'is_visible' => (bool) ($validated['is_visible'] ?? $pageSection->is_visible),
            'sort_order' => (int) ($validated['sort_order'] ?? $pageSection->sort_order),
        ]);

        return back()->with('success', 'Section updated.');
    }

    public function moveSection(Request $request, PageSection $pageSection): RedirectResponse
    {
        $direction = $request->input('direction') === 'up' ? 'up' : 'down';
        $siblings = PageSection::query()
            ->where('page_id', $pageSection->page_id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->values();

        $index = $siblings->search(fn ($s) => $s->id === $pageSection->id);
        if ($index === false) {
            return back();
        }

        $swapIndex = $direction === 'up' ? $index - 1 : $index + 1;
        if ($swapIndex >= 0 && $swapIndex < $siblings->count()) {
            $arr = $siblings->all();
            [$arr[$index], $arr[$swapIndex]] = [$arr[$swapIndex], $arr[$index]];
            foreach ($arr as $pos => $sec) {
                $sec->update(['sort_order' => $pos + 1]);
            }
        }

        return back()->with('success', 'Section order updated.');
    }

    public function destroySection(PageSection $pageSection): RedirectResponse
    {
        $pageSection->delete();

        return back()->with('success', 'Section removed.');
    }

    private function sanitizeSectionContent(string $blockType, array $content): array
    {
        if ($blockType === 'rich_text' && isset($content['body'])) {
            $content['body'] = HtmlSanitizer::sanitize((string) $content['body']);
        }

        return $content;
    }
}
