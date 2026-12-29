import React, { useMemo, useState } from 'react';
import AdminHeader from './AdminHeader';
import EmptyState from './EmptyState';
import PostDrawer, { type AdminPost } from './PostDrawer';
import { previewMediaUrl } from './types';

interface Props {
  initialPosts: AdminPost[];
  isDev: boolean;
}

export default function GistDashboard({ initialPosts, isDev }: Props) {
  const [postsList, setPostsList] = useState<AdminPost[]>(initialPosts);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<AdminPost | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    if (filter === 'all') return postsList;
    return postsList.filter((p) => p.status === filter);
  }, [postsList, filter]);

  const refreshPosts = async () => {
    const res = await fetch('/api/admin/posts');
    if (res.ok) {
      const data = (await res.json()) as { posts: AdminPost[] };
      setPostsList(data.posts);
    }
  };

  const handleNewPost = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setEditingPost(null);
    setDrawerOpen(true);
  };

  const handleEdit = (post: AdminPost) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setEditingPost(post);
    setDrawerOpen(true);
  };

  const handleSaved = async (msg: string) => {
    await refreshPosts();
    setStatusMsg(msg);
    setEditingPost(null);
    setDrawerOpen(false);
  };

  const handleToggleStatus = async (p: AdminPost) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/admin/posts/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error ?? 'Could not update post status.');
      return;
    }
    await refreshPosts();
    setStatusMsg(nextStatus === 'published' ? `Published "${p.title}".` : `Moved "${p.title}" to drafts.`);
  };

  const handleDelete = async (id: number) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/posts/${id}`, { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error ?? 'Could not delete post.');
      return;
    }
    setConfirmDeleteId(null);
    if (editingPost?.id === id) {
      setEditingPost(null);
      setDrawerOpen(false);
    }
    await refreshPosts();
    setStatusMsg('Post deleted.');
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <AdminHeader isDev={isDev} activeSection="gist" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
              /Admin &middot; Editorial
            </p>
            <h1 className="mt-1 font-serif text-[32px] leading-[38px] font-normal text-ink md:text-[40px] md:leading-[46px]">
              Gospel Gist &amp; News
            </h1>
          </div>

          <button
            type="button"
            onClick={handleNewPost}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-brown px-4 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M8 3v10M3 8h10" strokeLinecap="round" />
            </svg>
            <span>New Post</span>
          </button>
        </div>

        {statusMsg && !drawerOpen && (
          <div role="status" className="mt-6 rounded-md border border-line bg-digest px-4 py-2.5 text-[13px] font-bold text-ink">
            {statusMsg}
          </div>
        )}

        {errorMsg && !drawerOpen && (
          <div role="alert" className="mt-6 rounded-md border border-brown bg-white px-4 py-2.5 text-[13px] font-bold text-brown">
            {errorMsg}
          </div>
        )}

        <section aria-label="Manage Gist Posts" className="mt-8 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <h2 className="font-serif text-[26px] leading-[32px] font-normal text-ink">
              Manage Posts
            </h2>

            <div className="flex items-center gap-2" role="group" aria-label="Filter posts">
              {(['all', 'published', 'draft'] as const).map((tab) => {
                const active = filter === tab;
                const label = tab === 'all' ? 'All' : tab === 'published' ? 'Published' : 'Drafts';
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(tab)}
                    className={`inline-flex h-[30px] cursor-pointer items-center rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                      active
                        ? 'bg-brown text-white'
                        : 'border border-line bg-transparent text-ink hover:bg-tint'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredPosts.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line">
              {filteredPosts.map((p) => {
                const thumb = previewMediaUrl(p.coverKey);
                return (
                  <li key={p.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          width={56}
                          height={56}
                          className="h-14 w-14 shrink-0 rounded-sm bg-tint object-cover"
                        />
                      ) : (
                        <div className="h-14 w-14 shrink-0 rounded-sm bg-tint" aria-hidden="true" />
                      )}

                      <div className="min-w-0">
                        <span
                          className={`inline-block rounded-sm px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase ${
                            p.status === 'published'
                              ? 'bg-digest text-brown'
                              : 'bg-tint text-muted'
                          }`}
                        >
                          {p.status}
                        </span>
                        <p className="mt-1 truncate font-serif text-[20px] leading-[26px] text-ink">
                          {p.title}
                        </p>
                        <p className="truncate text-[13px] text-body">
                          {p.body.split(/\n\s*\n/)[0]}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(p)}
                        className={`inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[13px] font-bold transition-colors ${
                          p.status === 'published'
                            ? 'border border-line bg-white text-ink hover:bg-tint'
                            : 'bg-brown text-white hover:opacity-90'
                        }`}
                      >
                        {p.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEdit(p)}
                        className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink hover:bg-tint"
                      >
                        Edit
                      </button>

                      {confirmDeleteId === p.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDelete(p.id)}
                            className="inline-flex h-9 cursor-pointer items-center rounded-full bg-brown px-3.5 text-[12px] font-bold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line px-3 text-[12px] font-bold text-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${p.title}`}
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-line text-brown hover:bg-tint"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title={
                filter === 'draft'
                  ? 'No draft posts'
                  : filter === 'published'
                    ? 'No published posts'
                    : 'No gist posts yet'
              }
              description="Write a new post or switch filters."
              action={
                filter === 'all' ? (
                  <button
                    type="button"
                    onClick={handleNewPost}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full bg-brown px-4 text-[13px] font-bold text-white"
                  >
                    + New Post
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink hover:bg-tint"
                  >
                    Show all posts
                  </button>
                )
              }
            />
          )}
        </section>
      </main>

      <PostDrawer
        open={drawerOpen}
        editingPost={editingPost}
        onClose={() => {
          setEditingPost(null);
          setDrawerOpen(false);
        }}
        onSaved={handleSaved}
      />
    </div>
  );
}
