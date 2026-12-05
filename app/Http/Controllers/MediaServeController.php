<?php

namespace App\Http\Controllers;

use App\Models\MediaItem;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaServeController extends Controller
{
    public function show(MediaItem $mediaItem): StreamedResponse
    {
        if (empty($mediaItem->path) || ! Storage::disk($mediaItem->disk ?: 'public')->exists($mediaItem->path)) {
            abort(404);
        }

        return Storage::disk($mediaItem->disk ?: 'public')->response(
            $mediaItem->path,
            null,
            [
                'Cache-Control' => 'public, max-age=86400',
            ]
        );
    }
}
