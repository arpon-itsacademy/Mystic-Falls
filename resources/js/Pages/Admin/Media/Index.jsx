import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Upload, Video, Trash2, FolderPlus, Plus } from 'lucide-react';

export default function Index({ media, albums, allMediaChoices, filters }) {
    const [tab, setTab] = useState('library'); // library | albums
    const [uploadMode, setUploadMode] = useState('file');

    const fileForm = useForm({
        upload_kind: 'file',
        file: null,
        title: '',
        alt_text: '',
        caption: '',
        album_name: '',
    });

    const videoForm = useForm({
        upload_kind: 'external_video',
        title: '',
        external_url: '',
        caption: '',
        album_name: '',
    });

    const albumForm = useForm({
        title: '',
        description: '',
        cover_media_id: '',
        is_published: true,
    });

    const [attachState, setAttachState] = useState({});

    return (
        <AdminLayout
            title="Media Library & Gallery Albums"
            actions={
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setTab('library')}
                        className={`rounded-lg px-3.5 py-2 text-sm font-medium border ${
                            tab === 'library'
                                ? 'bg-emerald-900 text-white border-emerald-900'
                                : 'bg-white text-stone-700 border-stone-300'
                        }`}
                    >
                        Media Library
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('albums')}
                        className={`rounded-lg px-3.5 py-2 text-sm font-medium border ${
                            tab === 'albums'
                                ? 'bg-emerald-900 text-white border-emerald-900'
                                : 'bg-white text-stone-700 border-stone-300'
                        }`}
                    >
                        Gallery Albums ({albums.length})
                    </button>
                </div>
            }
        >
            <Head title="Media Library" />

            {tab === 'library' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {media.data.length === 0 ? (
                            <div className="sm:col-span-2 xl:col-span-3 rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
                                No media items uploaded yet.
                            </div>
                        ) : (
                            media.data.map((item) => (
                                <MediaCard key={item.id} item={item} />
                            ))
                        )}
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs space-y-4 h-fit">
                        <div className="flex gap-2 border-b border-stone-200 pb-3">
                            <button
                                type="button"
                                onClick={() => setUploadMode('file')}
                                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                                    uploadMode === 'file'
                                        ? 'bg-emerald-900 text-white border-emerald-900'
                                        : 'bg-stone-50 text-stone-700 border-stone-200'
                                }`}
                            >
                                Upload File
                            </button>
                            <button
                                type="button"
                                onClick={() => setUploadMode('video')}
                                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                                    uploadMode === 'video'
                                        ? 'bg-emerald-900 text-white border-emerald-900'
                                        : 'bg-stone-50 text-stone-700 border-stone-200'
                                }`}
                            >
                                Video URL
                            </button>
                        </div>

                        {uploadMode === 'file' ? (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    fileForm.post(route('admin.media.store'), {
                                        forceFormData: true,
                                        onSuccess: () => fileForm.reset(),
                                    });
                                }}
                                className="space-y-3"
                            >
                                <div>
                                    <label className="block text-xs font-medium text-stone-700">
                                        Image or Video (JPG/PNG/WebP/MP4/WebM)
                                    </label>
                                    <input
                                        type="file"
                                        required
                                        accept="image/*,video/mp4,video/webm"
                                        onChange={(e) => fileForm.setData('file', e.target.files?.[0] || null)}
                                        className="mt-1 block w-full text-xs"
                                    />
                                    {fileForm.errors.file && (
                                        <p className="mt-1 text-xs text-red-600">{fileForm.errors.file}</p>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    placeholder="Title (optional)"
                                    value={fileForm.data.title}
                                    onChange={(e) => fileForm.setData('title', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Alt text (accessibility)"
                                    value={fileForm.data.alt_text}
                                    onChange={(e) => fileForm.setData('alt_text', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Caption"
                                    value={fileForm.data.caption}
                                    onChange={(e) => fileForm.setData('caption', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                <button
                                    type="submit"
                                    disabled={fileForm.processing}
                                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    <Upload className="h-4 w-4" />
                                    <span>{fileForm.processing ? 'Uploading...' : 'Upload Media'}</span>
                                </button>
                            </form>
                        ) : (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    videoForm.post(route('admin.media.store'), {
                                        onSuccess: () => videoForm.reset(),
                                    });
                                }}
                                className="space-y-3"
                            >
                                <input
                                    type="text"
                                    required
                                    placeholder="Video title"
                                    value={videoForm.data.title}
                                    onChange={(e) => videoForm.setData('title', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                <input
                                    type="url"
                                    required
                                    placeholder="https://.../venue-tour.mp4"
                                    value={videoForm.data.external_url}
                                    onChange={(e) => videoForm.setData('external_url', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Caption"
                                    value={videoForm.data.caption}
                                    onChange={(e) => videoForm.setData('caption', e.target.value)}
                                    className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                                />
                                <button
                                    type="submit"
                                    disabled={videoForm.processing}
                                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white"
                                >
                                    <Video className="h-4 w-4" />
                                    <span>Add Video URL</span>
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {tab === 'albums' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-4">
                        {albums.map((album) => {
                            const draft = attachState[album.id] || {
                                media_item_id: allMediaChoices[0]?.id ? String(allMediaChoices[0].id) : '',
                                caption_override: '',
                            };
                            return (
                                <div key={album.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h3 className="text-base font-semibold text-stone-900">{album.title}</h3>
                                            {album.description && (
                                                <p className="text-xs text-stone-500">{album.description}</p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (window.confirm(`Delete album "${album.title}"?`)) {
                                                    router.delete(route('admin.media.albums.destroy', album.id));
                                                }
                                            }}
                                            className="text-xs text-red-700 hover:underline"
                                        >
                                            Delete Album
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {album.items.map((ai) => (
                                            <div key={ai.id} className="rounded-lg border border-stone-200 overflow-hidden bg-stone-50">
                                                {ai.media_item?.media_type === 'image' && (
                                                    <img
                                                        src={ai.media_item.url}
                                                        alt={ai.media_item.title}
                                                        className="h-24 w-full object-cover"
                                                    />
                                                )}
                                                <div className="p-2 text-[11px]">
                                                    <div className="truncate font-medium">{ai.media_item?.title}</div>
                                                    {ai.caption_override && (
                                                        <div className="truncate text-stone-500">{ai.caption_override}</div>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.delete(route('admin.media.albums.detach', ai.id))
                                                        }
                                                        className="mt-1 text-red-600 hover:underline"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            router.post(route('admin.media.albums.attach', album.id), draft);
                                        }}
                                        className="flex flex-wrap gap-2 border-t border-stone-100 pt-3"
                                    >
                                        <select
                                            value={draft.media_item_id}
                                            onChange={(e) =>
                                                setAttachState({
                                                    ...attachState,
                                                    [album.id]: { ...draft, media_item_id: e.target.value },
                                                })
                                            }
                                            className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                                        >
                                            {allMediaChoices.map((m) => (
                                                <option key={m.id} value={m.id}>
                                                    {m.title} ({m.media_type})
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="text"
                                            placeholder="Caption override (optional)"
                                            value={draft.caption_override}
                                            onChange={(e) =>
                                                setAttachState({
                                                    ...attachState,
                                                    [album.id]: { ...draft, caption_override: e.target.value },
                                                })
                                            }
                                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                                        />
                                        <button
                                            type="submit"
                                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-semibold text-white"
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                            <span>Add to Album</span>
                                        </button>
                                    </form>
                                </div>
                            );
                        })}
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs h-fit">
                        <h3 className="text-base font-semibold text-stone-900 flex items-center gap-1.5">
                            <FolderPlus className="h-4 w-4 text-emerald-800" />
                            <span>New Gallery Album</span>
                        </h3>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                albumForm.post(route('admin.media.albums.store'), {
                                    onSuccess: () => albumForm.reset(),
                                });
                            }}
                            className="mt-4 space-y-3"
                        >
                            <input
                                type="text"
                                required
                                placeholder="Album title (e.g. Grand Hall Weddings)"
                                value={albumForm.data.title}
                                onChange={(e) => albumForm.setData('title', e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <textarea
                                rows={2}
                                placeholder="Album description"
                                value={albumForm.data.description}
                                onChange={(e) => albumForm.setData('description', e.target.value)}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <button
                                type="submit"
                                className="w-full rounded-lg bg-emerald-900 px-4 py-2 text-sm font-semibold text-white"
                            >
                                Create Album
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

function MediaCard({ item }) {
    const [caption, setCaption] = useState(item.caption || '');
    const [title, setTitle] = useState(item.title || '');

    return (
        <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-xs flex flex-col">
            <div className="h-36 bg-stone-100 flex items-center justify-center overflow-hidden">
                {item.media_type === 'video' ? (
                    <video src={item.url} className="h-full w-full object-cover" />
                ) : (
                    <img src={item.url} alt={item.alt_text || item.title} className="h-full w-full object-cover" />
                )}
            </div>
            <div className="p-3 space-y-2 text-xs flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full rounded border border-stone-200 px-2 py-1 font-medium"
                    />
                    <input
                        type="text"
                        placeholder="Editable caption"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        className="w-full rounded border border-stone-200 px-2 py-1 text-stone-600"
                    />
                </div>
                <div className="flex items-center justify-between pt-1">
                    <button
                        type="button"
                        onClick={() =>
                            router.put(
                                route('admin.media.update', item.id),
                                { title, caption, alt_text: item.alt_text, album_name: item.album_name },
                                { preserveScroll: true }
                            )
                        }
                        className="font-semibold text-emerald-800 hover:underline"
                    >
                        Save
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (window.confirm(`Delete "${item.title}"?`)) {
                                router.delete(route('admin.media.destroy', item.id));
                            }
                        }}
                        className="text-red-600 hover:text-red-800"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>
        </div>
    );
}
