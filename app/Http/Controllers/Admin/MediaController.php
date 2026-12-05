<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryAlbum;
use App\Models\GalleryAlbumItem;
use App\Models\MediaItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class MediaController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->string('search'));
        $type = trim((string) $request->string('type'));

        $media = MediaItem::query()
            ->when($search !== '', fn ($q) => $q->where('title', 'like', "%{$search}%")->orWhere('caption', 'like', "%{$search}%"))
            ->when(in_array($type, ['image', 'video'], true), fn ($q) => $q->where('media_type', $type))
            ->orderByDesc('id')
            ->paginate(24)
            ->withQueryString();

        $albums = GalleryAlbum::query()
            ->with(['coverMedia', 'items.mediaItem'])
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->get();

        $allMediaChoices = MediaItem::query()->orderByDesc('id')->limit(200)->get(['id', 'title', 'media_type', 'path', 'external_url']);

        return Inertia::render('Admin/Media/Index', [
            'media' => $media,
            'albums' => $albums,
            'allMediaChoices' => $allMediaChoices,
            'filters' => [
                'search' => $search,
                'type' => $type,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $kind = $request->input('upload_kind', 'file');

        if ($kind === 'external_video') {
            $validated = $request->validate([
                'title' => ['required', 'string', 'max:180'],
                'external_url' => ['required', 'url', 'max:1000'],
                'caption' => ['nullable', 'string', 'max:500'],
                'album_name' => ['nullable', 'string', 'max:100'],
            ]);

            MediaItem::create([
                'title' => $validated['title'],
                'caption' => $validated['caption'] ?? null,
                'album_name' => $validated['album_name'] ?? null,
                'media_type' => MediaItem::TYPE_VIDEO,
                'disk' => 'external',
                'external_url' => $validated['external_url'],
                'uploaded_by' => $request->user()?->id,
            ]);

            return back()->with('success', 'External video added to Media Library.');
        }

        $validated = $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif,mp4,webm', 'max:51200'],
            'title' => ['nullable', 'string', 'max:180'],
            'alt_text' => ['nullable', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:500'],
            'album_name' => ['nullable', 'string', 'max:100'],
        ]);

        $file = $request->file('file');
        $mime = (string) $file->getMimeType();
        $isVideo = str_starts_with($mime, 'video/');

        $path = $file->store('mystic-falls/media', 'public');
        $width = null;
        $height = null;

        if (! $isVideo && ($info = @getimagesize($file->getRealPath()))) {
            $width = $info[0] ?? null;
            $height = $info[1] ?? null;
        }

        MediaItem::create([
            'title' => $validated['title'] ?: pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
            'alt_text' => $validated['alt_text'] ?? null,
            'caption' => $validated['caption'] ?? null,
            'album_name' => $validated['album_name'] ?? null,
            'media_type' => $isVideo ? MediaItem::TYPE_VIDEO : MediaItem::TYPE_IMAGE,
            'disk' => 'public',
            'path' => $path,
            'mime_type' => $mime,
            'size_bytes' => $file->getSize(),
            'width' => $width,
            'height' => $height,
            'uploaded_by' => $request->user()?->id,
        ]);

        return back()->with('success', 'Media file uploaded.');
    }

    public function update(Request $request, MediaItem $mediaItem): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'alt_text' => ['nullable', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:500'],
            'album_name' => ['nullable', 'string', 'max:100'],
        ]);

        $mediaItem->update($validated);

        return back()->with('success', 'Media item metadata updated.');
    }

    public function destroy(MediaItem $mediaItem): RedirectResponse
    {
        if (! empty($mediaItem->path) && $mediaItem->disk === 'public') {
            Storage::disk('public')->delete($mediaItem->path);
        }

        $mediaItem->delete();

        return back()->with('success', 'Media item deleted.');
    }

    public function storeAlbum(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:1000'],
            'cover_media_id' => ['nullable', 'integer', 'exists:media_items,id'],
            'is_published' => ['boolean'],
        ]);

        $base = Str::slug($validated['title']) ?: 'album';
        $slug = $base;
        $i = 1;
        while (GalleryAlbum::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        GalleryAlbum::create([
            'title' => $validated['title'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'cover_media_id' => $validated['cover_media_id'] ?: null,
            'is_published' => (bool) ($validated['is_published'] ?? true),
        ]);

        return back()->with('success', 'Gallery album created.');
    }

    public function attachAlbumItem(Request $request, GalleryAlbum $galleryAlbum): RedirectResponse
    {
        $validated = $request->validate([
            'media_item_id' => ['required', 'integer', 'exists:media_items,id'],
            'caption_override' => ['nullable', 'string', 'max:500'],
        ]);

        GalleryAlbumItem::updateOrCreate(
            [
                'gallery_album_id' => $galleryAlbum->id,
                'media_item_id' => (int) $validated['media_item_id'],
            ],
            [
                'caption_override' => $validated['caption_override'] ?? null,
                'sort_order' => (int) ($galleryAlbum->items()->max('sort_order') + 1),
            ]
        );

        return back()->with('success', 'Media added to gallery album.');
    }

    public function detachAlbumItem(GalleryAlbumItem $galleryAlbumItem): RedirectResponse
    {
        $galleryAlbumItem->delete();

        return back()->with('success', 'Removed item from album.');
    }

    public function destroyAlbum(GalleryAlbum $galleryAlbum): RedirectResponse
    {
        $galleryAlbum->delete();

        return back()->with('success', 'Gallery album deleted.');
    }
}
