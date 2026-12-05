<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MediaItem extends Model
{
    public const TYPE_IMAGE = 'image';
    public const TYPE_VIDEO = 'video';

    protected $fillable = [
        'title',
        'alt_text',
        'caption',
        'album_name',
        'media_type',
        'disk',
        'path',
        'external_url',
        'mime_type',
        'size_bytes',
        'width',
        'height',
        'sort_order',
        'uploaded_by',
    ];

    protected $appends = ['url'];

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    public function getUrlAttribute(): ?string
    {
        if (! empty($this->path)) {
            return route('media.serve', $this->id, false);
        }

        return $this->external_url;
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
