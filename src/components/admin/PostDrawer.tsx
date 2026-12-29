import React, { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { TextAreaInput, TextInput } from './FormFields';
import { formatBytes, MAX_SIZES } from './types';

export interface AdminPost {
  id: number;
  title: string;
  slug: string;
  body: string;
  coverKey: string | null;
  status: 'draft' | 'published';
  publishedAt: string | number | Date | null;
}

interface Props {
  open: boolean;
  editingPost: AdminPost | null;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}

export default function PostDrawer({ open, editingPost, onClose, onSaved }: Props) {
  const [title, setTitle] = useState('');
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadLabel, setUploadLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; body?: string }>({});

  const titleRef = useRef<HTMLDivElement>(null);
  const isUploading = uploadProgress !== null && uploadProgress < 100;

  useEffect(() => {
    if (!open) return;
    if (editingPost) {
      setTitle(editingPost.title);
      setCoverKey(editingPost.coverKey);
      setBody(editingPost.body);
    } else {
      setTitle('');
      setCoverKey(null);
      setBody('');
    }
    setUploadProgress(null);
    setUploadLabel('');
    setErrorMsg(null);
    setFieldErrors({});
    setIsDirty(false);
    setTimeout(() => {
      const input = titleRef.current?.querySelector('input');
      input?.focus();
    }, 60);
  }, [open, editingPost]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty || isUploading) e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isUploading]);

  const handleClose = () => {
    if (isUploading && !window.confirm('An upload is still in progress. Leave and cancel it?')) return;
    if (isDirty && !window.confirm('You have unsaved changes. Discard them?')) return;
    onClose();
  };

  const uploadCover = async (file: File) => {
    setErrorMsg(null);
    if (file.size <= 0 || file.size > MAX_SIZES.cover) {
      setErrorMsg(`Cover exceeds the ${formatBytes(MAX_SIZES.cover)} limit.`);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg(`Unsupported cover file type (${file.type || 'unknown'}).`);
      return;
    }

    setUploadProgress(0);
    setUploadLabel('Uploading Cover...');

    try {
      const urlRes = await fetch('/api/admin/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: file.type, sizeBytes: file.size }),
      });
      if (!urlRes.ok) throw new Error((await urlRes.text()) || 'Could not request upload URL.');
      const { key, url } = (await urlRes.json()) as { key: string; url: string };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', url);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`Upload failed (${xhr.status}).`));
        };
        xhr.onerror = () => reject(new Error('Network error during upload.'));
        xhr.send(file);
      });

      setUploadProgress(100);
      setCoverKey(key);
      setIsDirty(true);
      setUploadLabel(`Ready: Cover · ${formatBytes(file.size)}`);
    } catch (err) {
      setUploadProgress(null);
      setUploadLabel('');
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSubmit = async (targetStatus: 'draft' | 'published') => {
    setErrorMsg(null);
    if (isUploading) {
      setErrorMsg('Wait for the active cover upload to finish.');
      return;
    }

    const nextErrors: { title?: string; body?: string } = {};
    if (!title.trim()) nextErrors.title = 'Post title is required.';
    if (targetStatus === 'published' && !body.trim()) {
      nextErrors.body = 'Post body is required to publish.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('Please fix the highlighted fields below.');
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const endpoint = editingPost ? `/api/admin/posts/${editingPost.id}` : '/api/admin/posts';
      const method = editingPost ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          coverKey,
          body: body.trim(),
          status: targetStatus,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Could not save post.');
        return;
      }

      const msg =
        targetStatus === 'published'
          ? editingPost
            ? 'Post updated and published.'
            : 'Post published.'
          : editingPost
            ? 'Draft updated.'
            : 'Saved as draft.';
      setIsDirty(false);
      await onSaved(msg);
    } catch {
      setErrorMsg('Network error while saving post.');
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
        aria-label={editingPost ? 'Edit Post' : 'New Gist Post'}
        className="relative z-10 flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-line bg-digest p-5 md:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
              {editingPost ? 'Editing Post' : 'Editorial Studio'}
            </p>
            <h2 className="mt-1 font-serif text-[24px] leading-[30px] font-normal text-ink">
              {editingPost ? 'Update Gist Post' : 'Write Gospel Gist Post'}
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
          <div ref={titleRef}>
            <TextInput
              id="post-title"
              label="Post Title *"
              hint={<span className="text-[11px] text-muted">Required</span>}
              error={fieldErrors.title}
              value={title}
              placeholder="e.g. Harbor Choir Announces Autumn Tour"
              onInput={(val) => {
                setTitle(val);
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
                setIsDirty(true);
              }}
            />
          </div>

          <div className="flex flex-col gap-2 rounded-md border border-line bg-white/80 p-3.5">
            <label
              htmlFor="post-cover"
              className="flex min-h-[56px] cursor-pointer flex-col justify-center rounded-md border border-dashed border-line bg-cream/60 px-3 py-2 text-[12px] hover:border-brown"
            >
              <span className="font-bold text-ink">
                {coverKey ? 'Replace Cover Image' : 'Cover Image'}
              </span>
              <span className="text-[11px] text-muted">
                {coverKey ? 'Cover attached' : 'Optional · JPG / PNG / WebP · max 5 MB'}
              </span>
            </label>
            <input
              id="post-cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const f = e.target.files?.[0];
                if (f) void uploadCover(f);
                e.target.value = '';
              }}
            />

            {uploadProgress !== null && (
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-body">
                  <span>{uploadLabel}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-tint">
                  <div className="h-full bg-brown transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}
          </div>

          <TextAreaInput
            id="post-body"
            label="Body *"
            rows={10}
            value={body}
            error={fieldErrors.body}
            hint={<span className="text-[11px] text-muted">Blank lines start new paragraphs</span>}
            placeholder="Write the story in plain text. Separate paragraphs with a blank line..."
            onInput={(val) => {
              setBody(val);
              setFieldErrors((prev) => ({ ...prev, body: undefined }));
              setIsDirty(true);
            }}
          />

          <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full bg-brown px-5 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Publish Post'}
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
