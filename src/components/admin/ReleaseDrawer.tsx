import React, { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { SelectInput, TextAreaInput, TextInput } from './FormFields';
import {
  extractYoutubeIdClient,
  formatBytes,
  formatDuration,
  MAX_SIZES,
  readMediaDuration,
  STYLE_OPTIONS,
  TYPE_OPTIONS,
  type AdminArtist,
  type AdminRelease,
  type FieldErrors,
} from './types';

interface Props {
  open: boolean;
  editingRelease: AdminRelease | null;
  artists: AdminArtist[];
  onClose: () => void;
  onSaved: (message: string, createdArtist?: AdminArtist) => Promise<void>;
}

export default function ReleaseDrawer({
  open,
  editingRelease,
  artists,
  onClose,
  onSaved,
}: Props) {
  const [type, setType] = useState<'song' | 'video' | 'mixtape' | 'album'>('song');
  const [style, setStyle] = useState<string>('Worship');
  const [artistMode, setArtistMode] = useState<string>(artists[0] ? String(artists[0].id) : '__new__');
  const [newArtistName, setNewArtistName] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [audioKey, setAudioKey] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [videoKey, setVideoKey] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [sizeBytes, setSizeBytes] = useState<number | null>(null);
  const [videoSizeBytes, setVideoSizeBytes] = useState<number | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [credits, setCredits] = useState<string>('');
  const [lyrics, setLyrics] = useState<string>('');
  const [featured, setFeatured] = useState<boolean>(false);

  const [isDirty, setIsDirty] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadLabel, setUploadLabel] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const typeSelectRef = useRef<HTMLSelectElement>(null);
  const isUploading = uploadProgress !== null && uploadProgress < 100;

  useEffect(() => {
    if (!open) return;
    if (editingRelease) {
      setType(editingRelease.type);
      setStyle(editingRelease.style || 'Worship');
      setArtistMode(String(editingRelease.artistId));
      setNewArtistName('');
      setTitle(editingRelease.title);
      setAudioKey(editingRelease.audioKey);
      setCoverKey(editingRelease.coverKey);
      setVideoKey(editingRelease.videoKey);
      setDurationSeconds(editingRelease.durationSeconds);
      setSizeBytes(editingRelease.sizeBytes);
      setVideoSizeBytes(editingRelease.videoSizeBytes);
      setYoutubeUrl(
        editingRelease.youtubeId
          ? `https://www.youtube.com/watch?v=${editingRelease.youtubeId}`
          : '',
      );
      setDescription(editingRelease.description ?? '');
      setCredits(editingRelease.credits ?? '');
      setLyrics(editingRelease.lyrics ?? '');
      setFeatured(Boolean(editingRelease.featured));
    } else {
      setType('song');
      setStyle('Worship');
      setArtistMode(artists[0] ? String(artists[0].id) : '__new__');
      setNewArtistName('');
      setTitle('');
      setAudioKey(null);
      setCoverKey(null);
      setVideoKey(null);
      setDurationSeconds(null);
      setSizeBytes(null);
      setVideoSizeBytes(null);
      setYoutubeUrl('');
      setDescription('');
      setCredits('');
      setLyrics('');
      setFeatured(false);
    }
    setUploadProgress(null);
    setUploadLabel('');
    setErrorMsg(null);
    setFieldErrors({});
    setIsDirty(false);
    setTimeout(() => typeSelectRef.current?.focus(), 60);
  }, [open, editingRelease]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty || isUploading) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isUploading]);

  const artistOptions = useMemo(
    () => [
      ...artists.map((a) => ({ value: String(a.id), label: a.name })),
      { value: '__new__', label: '+ Add new artist...' },
    ],
    [artists],
  );

  const parsedYoutubeId = useMemo(() => extractYoutubeIdClient(youtubeUrl), [youtubeUrl]);

  const handleClose = () => {
    if (isUploading && !window.confirm('An upload is still in progress. Leave and cancel it?')) {
      return;
    }
    if (isDirty && !window.confirm('You have unsaved changes. Discard them?')) {
      return;
    }
    onClose();
  };

  const uploadFile = async (kind: 'audio' | 'cover' | 'video', file: File) => {
    setErrorMsg(null);
    if (file.size <= 0 || file.size > MAX_SIZES[kind]) {
      setErrorMsg(`${kind.toUpperCase()} exceeds the ${formatBytes(MAX_SIZES[kind])} limit.`);
      return;
    }

    const contentType = file.type;
    const allowedTypes: Record<'audio' | 'cover' | 'video', string[]> = {
      audio: ['audio/mpeg'],
      video: ['video/mp4'],
      cover: ['image/jpeg', 'image/png', 'image/webp'],
    };

    if (!allowedTypes[kind].includes(contentType)) {
      setErrorMsg(`Unsupported ${kind} file type (${contentType || 'unknown'}).`);
      return;
    }

    if (kind === 'audio') {
      const dur = await readMediaDuration(file, 'audio');
      if (dur) setDurationSeconds(dur);
    } else if (kind === 'video' && !audioKey) {
      const dur = await readMediaDuration(file, 'video');
      if (dur) setDurationSeconds(dur);
    }

    setUploadProgress(0);
    setUploadLabel(`Uploading ${kind.toUpperCase()}...`);

    try {
      const urlRes = await fetch('/api/admin/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType, sizeBytes: file.size }),
      });

      if (!urlRes.ok) {
        throw new Error((await urlRes.text()) || 'Could not request upload URL.');
      }

      const { key, url } = (await urlRes.json()) as { key: string; url: string };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', url);
        xhr.setRequestHeader('Content-Type', contentType);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`Upload failed (${xhr.status}).`));
        };
        xhr.onerror = () => reject(new Error('Network error during upload.'));
        xhr.send(file);
      });

      setUploadProgress(100);
      setIsDirty(true);

      if (kind === 'audio') {
        setAudioKey(key);
        setSizeBytes(file.size);
        setFieldErrors((prev) => ({ ...prev, audio: undefined }));
        setUploadLabel(`Ready: MP3 · ${formatBytes(file.size)}`);
      } else if (kind === 'video') {
        setVideoKey(key);
        setVideoSizeBytes(file.size);
        setUploadLabel(`Ready: MP4 · ${formatBytes(file.size)}`);
      } else {
        setCoverKey(key);
        setFieldErrors((prev) => ({ ...prev, cover: undefined }));
        setUploadLabel(`Ready: Cover · ${formatBytes(file.size)}`);
      }
    } catch (err) {
      setUploadProgress(null);
      setUploadLabel('');
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSubmit = async (targetStatus: 'draft' | 'published') => {
    setErrorMsg(null);
    if (isUploading) {
      setErrorMsg('Wait for the active file upload to finish.');
      return;
    }

    const nextErrors: FieldErrors = {};
    if (!title.trim()) nextErrors.title = 'Release title is required.';

    const isNewArtist = artistMode === '__new__';
    if (isNewArtist && !newArtistName.trim()) {
      nextErrors.newArtistName = 'Enter a new artist or choir name.';
    }
    if (youtubeUrl.trim() && !parsedYoutubeId) {
      nextErrors.youtube = 'Enter a valid youtube.com/watch, youtu.be, or /live/ link.';
    }
    if (targetStatus === 'published') {
      if (!coverKey) nextErrors.cover = 'Cover art is required to publish.';
      if ((type === 'song' || type === 'album' || type === 'mixtape') && !audioKey) {
        nextErrors.audio = 'An MP3 upload is required to publish this type.';
      }
      if (type === 'video' && !parsedYoutubeId) {
        nextErrors.youtube = 'A valid YouTube link is required to publish a video.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('Please fix the highlighted fields below.');
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        type,
        style,
        artistId: isNewArtist ? null : Number(artistMode),
        newArtistName: isNewArtist ? newArtistName.trim() : null,
        title: title.trim(),
        audioKey,
        coverKey,
        videoKey: type === 'video' ? videoKey : null,
        youtubeUrl: youtubeUrl.trim() || null,
        description: description.trim() || null,
        credits: credits.trim() || null,
        lyrics: lyrics.trim() || null,
        durationSeconds,
        status: targetStatus,
        featured,
      };

      const endpoint = editingRelease
        ? `/api/admin/releases/${editingRelease.id}`
        : '/api/admin/releases';
      const method = editingRelease ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string; release?: AdminRelease };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Could not save release.');
        return;
      }

      const createdArtist =
        isNewArtist && data.release
          ? { id: data.release.artistId, name: newArtistName.trim(), slug: '' }
          : undefined;

      const msg =
        targetStatus === 'published'
          ? editingRelease
            ? 'Release updated and published.'
            : 'Release published.'
          : editingRelease
            ? 'Draft updated.'
            : 'Saved as draft.';

      setIsDirty(false);
      await onSaved(msg, createdArtist);
    } catch {
      setErrorMsg('Network error while saving release.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]" aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={editingRelease ? 'Edit Release' : 'Upload Studio'}
        className="relative z-10 flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-line bg-digest p-5 md:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
              {editingRelease ? 'Editing Release' : 'Upload Studio'}
            </p>
            <h2 className="mt-1 font-serif text-[24px] leading-[30px] font-normal text-ink">
              {editingRelease ? 'Update Release Details' : 'Publish Song, Video, Concert or Mixtape'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close drawer"
            onClick={handleClose}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink hover:bg-tint"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="mt-4 rounded-md border border-brown bg-white px-3.5 py-2.5 text-[13px] font-bold text-brown">
            {errorMsg}
          </div>
        )}

        <form
          className="mt-5 flex flex-1 flex-col gap-4"
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            void handleSubmit('published');
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectInput
              id="release-type"
              label="Type"
              selectRef={typeSelectRef}
              value={type}
              options={TYPE_OPTIONS}
              onChange={(val) => {
                setType(val as AdminRelease['type']);
                setFieldErrors((prev) => ({ ...prev, audio: undefined, youtube: undefined }));
                setIsDirty(true);
              }}
            />

            <SelectInput
              id="release-style"
              label="Style / Genre"
              value={style}
              options={STYLE_OPTIONS}
              onChange={(val) => {
                setStyle(val);
                setIsDirty(true);
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectInput
              id="release-artist"
              label="Artist / Choir *"
              hint={<span className="text-[11px] text-muted">Required</span>}
              value={artistMode}
              options={artistOptions}
              onChange={(val) => {
                setArtistMode(val);
                setFieldErrors((prev) => ({ ...prev, newArtistName: undefined }));
                setIsDirty(true);
              }}
            />

            <TextInput
              id="release-title"
              label="Release Title *"
              hint={<span className="text-[11px] text-muted">Required</span>}
              error={fieldErrors.title}
              value={title}
              placeholder="e.g. River of Peace (Live)"
              onInput={(val) => {
                setTitle(val);
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
                setIsDirty(true);
              }}
            />
          </div>

          {artistMode === '__new__' && (
            <TextInput
              id="new-artist-name"
              label="New Artist / Choir Name *"
              hint={<span className="text-[11px] text-muted">Required</span>}
              error={fieldErrors.newArtistName}
              value={newArtistName}
              placeholder="e.g. Harbor Choir"
              onInput={(val) => {
                setNewArtistName(val);
                setFieldErrors((prev) => ({ ...prev, newArtistName: undefined }));
                setIsDirty(true);
              }}
            />
          )}

          <div className="flex flex-col gap-3 rounded-md border border-line bg-white/80 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="upload-mp3"
                  className={`flex min-h-[56px] cursor-pointer flex-col justify-center rounded-md border border-dashed bg-cream/60 px-3 py-2 text-[12px] hover:border-brown ${
                    fieldErrors.audio ? 'border-brown' : 'border-line'
                  }`}
                >
                  <span className="font-bold text-ink">
                    {audioKey ? 'Replace MP3' : 'Upload MP3'}
                    {type !== 'video' ? ' *' : ''}
                  </span>
                  <span className="text-[11px] text-muted">
                    {audioKey
                      ? `${formatDuration(durationSeconds) || 'Audio'} · ${formatBytes(sizeBytes) || 'Attached'}`
                      : type !== 'video'
                        ? 'Required to publish · max 100 MB'
                        : 'Optional · max 100 MB'}
                  </span>
                </label>
                <input
                  id="upload-mp3"
                  type="file"
                  accept="audio/mpeg,.mp3"
                  className="sr-only"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadFile('audio', f);
                    e.target.value = '';
                  }}
                />
                {fieldErrors.audio && (
                  <p className="mt-1 text-[11px] font-bold text-brown">{fieldErrors.audio}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="upload-cover"
                  className={`flex min-h-[56px] cursor-pointer flex-col justify-center rounded-md border border-dashed bg-cream/60 px-3 py-2 text-[12px] hover:border-brown ${
                    fieldErrors.cover ? 'border-brown' : 'border-line'
                  }`}
                >
                  <span className="font-bold text-ink">
                    {coverKey ? 'Replace Cover Art' : 'Cover Art *'}
                  </span>
                  <span className="text-[11px] text-muted">
                    {coverKey ? 'Cover attached' : 'Required to publish · max 5 MB'}
                  </span>
                </label>
                <input
                  id="upload-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadFile('cover', f);
                    e.target.value = '';
                  }}
                />
                {fieldErrors.cover && (
                  <p className="mt-1 text-[11px] font-bold text-brown">{fieldErrors.cover}</p>
                )}
              </div>
            </div>

            {type === 'video' && (
              <div>
                <label
                  htmlFor="upload-mp4"
                  className="flex min-h-[54px] cursor-pointer flex-col justify-center rounded-md border border-dashed border-line bg-cream/60 px-3 py-2 text-[12px] hover:border-brown"
                >
                  <span className="font-bold text-ink">
                    {videoKey ? 'Replace MP4 (optional)' : 'Upload MP4 (optional, videos only)'}
                  </span>
                  <span className="text-[11px] text-muted">
                    {videoKey
                      ? `Video attached · ${formatBytes(videoSizeBytes) || 'MP4'}`
                      : 'Offered as a download · max 500 MB'}
                  </span>
                </label>
                <input
                  id="upload-mp4"
                  type="file"
                  accept="video/mp4,.mp4"
                  className="sr-only"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadFile('video', f);
                    e.target.value = '';
                  }}
                />
              </div>
            )}

            {uploadProgress !== null && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-body">
                  <span>{uploadLabel}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-tint">
                  <div
                    className="h-full bg-brown transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <TextInput
            id="release-youtube"
            type="url"
            label={type === 'video' ? 'YouTube Link (used for watching) *' : 'YouTube Link (used for watching)'}
            value={youtubeUrl}
            placeholder="https://www.youtube.com/watch?v=..."
            error={fieldErrors.youtube}
            hint={
              parsedYoutubeId ? (
                <span className="text-[11px] font-bold text-brown">ID: {parsedYoutubeId}</span>
              ) : (
                <span className="text-[11px] text-muted">
                  {type === 'video' ? 'Required to publish' : 'Optional'}
                </span>
              )
            }
            onInput={(val) => {
              setYoutubeUrl(val);
              setFieldErrors((prev) => ({ ...prev, youtube: undefined }));
              setIsDirty(true);
            }}
          />

          <TextAreaInput
            id="release-description"
            label="Description"
            rows={2}
            value={description}
            hint={<span className="text-[11px] text-muted">Optional</span>}
            placeholder="Short summary shown on the homepage and release page..."
            onInput={(val) => {
              setDescription(val);
              setIsDirty(true);
            }}
          />

          <TextAreaInput
            id="release-credits"
            label="Credits"
            rows={3}
            value={credits}
            hint={<span className="text-[11px] text-muted">Optional</span>}
            placeholder={"Lead Vocal: ...\nProduced By: ...\nRecorded At: ..."}
            onInput={(val) => {
              setCredits(val);
              setIsDirty(true);
            }}
          />

          <TextAreaInput
            id="release-lyrics"
            label="Lyrics"
            rows={4}
            value={lyrics}
            hint={<span className="text-[11px] text-muted">Optional</span>}
            placeholder="Paste song lyrics or concert notes..."
            onInput={(val) => {
              setLyrics(val);
              setIsDirty(true);
            }}
          />

          <label
            htmlFor="release-featured"
            className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-white/80 px-3.5 py-2.5"
          >
            <input
              id="release-featured"
              type="checkbox"
              checked={featured}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setFeatured((e.target as HTMLInputElement).checked);
                setIsDirty(true);
              }}
              className="mt-0.5 h-4 w-4 accent-brown"
            />
            <span>
              <span className="block text-[13px] font-bold text-ink">
                Feature on homepage hero
              </span>
              <span className="block text-[11px] text-muted">
                When published, displays this release as the main hero banner on the homepage.
              </span>
            </span>
          </label>

          <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full bg-brown px-5 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Publish Release'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit('draft')}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink transition-colors hover:bg-tint disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full px-3 text-[13px] font-bold text-muted hover:text-ink"
            >
              Close
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
