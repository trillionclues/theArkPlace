import React, { useMemo, useState } from 'react';
import AdminHeader from './AdminHeader';
import AdminStats from './AdminStats';
import ReleaseCatalog from './ReleaseCatalog';
import ReleaseDrawer from './ReleaseDrawer';
import { type AdminArtist, type AdminRelease } from './types';

interface Props {
  initialReleases: AdminRelease[];
  initialArtists: AdminArtist[];
  isDev: boolean;
}

export default function AdminDashboard({ initialReleases, initialArtists, isDev }: Props) {
  const [releasesList, setReleasesList] = useState<AdminRelease[]>(initialReleases);
  const [artistsList, setArtistsList] = useState<AdminArtist[]>(initialArtists);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRelease, setEditingRelease] = useState<AdminRelease | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const stats = useMemo(() => {
    let plays = 0;
    let downloads = 0;
    let published = 0;
    let drafts = 0;
    for (const r of releasesList) {
      plays += r.plays;
      downloads += r.downloads;
      if (r.status === 'published') published += 1;
      else drafts += 1;
    }
    return { plays, downloads, published, drafts };
  }, [releasesList]);

  const refreshCatalog = async () => {
    const res = await fetch('/api/admin/releases');
    if (res.ok) {
      const data = (await res.json()) as { releases: AdminRelease[] };
      setReleasesList(data.releases);
    }
  };

  const handleOpenNewUpload = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setEditingRelease(null);
    setDrawerOpen(true);
  };

  const handleEdit = (release: AdminRelease) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setEditingRelease(release);
    setDrawerOpen(true);
  };

  const handleSaved = async (message: string, createdArtist?: AdminArtist) => {
    if (createdArtist) {
      setArtistsList((prev) =>
        prev.some((a) => a.id === createdArtist.id)
          ? prev
          : [...prev, createdArtist].sort((a, b) => a.name.localeCompare(b.name)),
      );
    }
    await refreshCatalog();
    setStatusMsg(message);
    setEditingRelease(null);
    setDrawerOpen(false);
  };

  const handleToggleStatus = async (r: AdminRelease) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const nextStatus = r.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/admin/releases/${r.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error ?? 'Could not update release status.');
      return;
    }
    await refreshCatalog();
    setStatusMsg(
      nextStatus === 'published' ? `Published "${r.title}".` : `Moved "${r.title}" to drafts.`,
    );
  };

  const handleDelete = async (id: number) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/releases/${id}`, { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error ?? 'Could not delete release.');
      return;
    }
    if (editingRelease?.id === id) {
      setEditingRelease(null);
      setDrawerOpen(false);
    }
    await refreshCatalog();
    setStatusMsg('Release and its stored media files were deleted.');
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <AdminHeader isDev={isDev} onNewUpload={handleOpenNewUpload} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
              Content Management
            </p>
            <h1 className="mt-1 font-serif text-[32px] leading-[38px] font-normal text-ink md:text-[40px] md:leading-[46px]">
              Publishing &amp; Media Dashboard
            </h1>
          </div>

          <button
            type="button"
            onClick={handleOpenNewUpload}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-brown px-4 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M8 3v10M3 8h10" strokeLinecap="round" />
            </svg>
            <span>New Upload</span>
          </button>
        </div>

        <AdminStats
          plays={stats.plays}
          downloads={stats.downloads}
          published={stats.published}
          drafts={stats.drafts}
        />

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

        <ReleaseCatalog
          releases={releasesList}
          onNewUpload={handleOpenNewUpload}
          onEdit={handleEdit}
          onToggleStatus={(r) => void handleToggleStatus(r)}
          onDelete={(id) => void handleDelete(id)}
        />
      </main>

      <ReleaseDrawer
        open={drawerOpen}
        editingRelease={editingRelease}
        artists={artistsList}
        onClose={() => {
          setEditingRelease(null);
          setDrawerOpen(false);
        }}
        onSaved={handleSaved}
      />
    </div>
  );
}
