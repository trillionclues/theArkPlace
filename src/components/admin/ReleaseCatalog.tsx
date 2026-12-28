import React, { useMemo, useState } from 'react';
import EmptyState from './EmptyState';
import {
  formatBytes,
  formatDuration,
  PAGE_SIZE,
  previewMediaUrl,
  type AdminRelease,
} from './types';

interface Props {
  releases: AdminRelease[];
  onNewUpload: () => void;
  onEdit: (release: AdminRelease) => void;
  onToggleStatus: (release: AdminRelease) => void;
  onDelete: (id: number) => void;
}

export default function ReleaseCatalog({
  releases,
  onNewUpload,
  onEdit,
  onToggleStatus,
  onDelete,
}: Props) {
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const filteredReleases = useMemo(() => {
    if (filter === 'all') return releases;
    return releases.filter((r) => r.status === filter);
  }, [releases, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredReleases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedReleases = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredReleases.slice(start, start + PAGE_SIZE);
  }, [filteredReleases, safePage]);

  return (
    <section id="manage-catalog" aria-label="Manage Releases" className="mt-8 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
            /Admin &middot; Releases
          </p>
          <h2 className="mt-1 font-serif text-[26px] leading-[32px] font-normal text-ink">
            Manage Releases
          </h2>
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Filter releases">
          {(['all', 'published', 'draft'] as const).map((tab) => {
            const active = filter === tab;
            const label = tab === 'all' ? 'All' : tab === 'published' ? 'Published' : 'Drafts';
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFilter(tab);
                  setPage(1);
                }}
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

      {paginatedReleases.length > 0 ? (
        <>
          <ul className="flex flex-col divide-y divide-line">
            {paginatedReleases.map((r) => {
              const thumb = previewMediaUrl(r.coverKey);
              const dur = formatDuration(r.durationSeconds);
              const size = formatBytes(r.sizeBytes ?? r.videoSizeBytes);
              return (
                <li key={r.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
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
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`rounded-sm px-2 py-0.5 font-bold tracking-wider uppercase ${
                            r.status === 'published'
                              ? 'bg-digest text-brown'
                              : 'bg-tint text-muted'
                          }`}
                        >
                          {r.status}
                        </span>
                        {r.featured && (
                          <span className="rounded-sm bg-brown px-2 py-0.5 font-bold tracking-wider uppercase text-white">
                            Hero
                          </span>
                        )}
                        <span className="text-muted tabular-nums">
                          {dur && <span>{dur}</span>}
                          {dur && size && <span> &middot; </span>}
                          {size && <span>{size}</span>}
                          {r.youtubeId && <span> &middot; YouTube</span>}
                          {r.videoKey && <span> &middot; MP4</span>}
                        </span>
                      </div>

                      <p className="mt-1 truncate font-serif text-[20px] leading-[26px] text-ink">
                        {r.title}
                      </p>
                      <p className="truncate text-[13px] text-body">
                        {r.artistName} &middot; {r.type}
                        {r.style ? ` · ${r.style}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(r)}
                      className={`inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[13px] font-bold transition-colors ${
                        r.status === 'published'
                          ? 'border border-line bg-white text-ink hover:bg-tint'
                          : 'bg-brown text-white hover:opacity-90'
                      }`}
                    >
                      {r.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit(r)}
                      className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink hover:bg-tint"
                    >
                      Edit
                    </button>

                    {confirmDeleteId === r.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDelete(r.id);
                          }}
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
                        aria-label={`Delete ${r.title}`}
                        onClick={() => setConfirmDeleteId(r.id)}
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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[12px] text-muted tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(safePage * PAGE_SIZE, filteredReleases.length)} of{' '}
              {filteredReleases.length}
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-line bg-white px-3 text-[12px] font-bold text-ink hover:bg-tint disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  aria-current={pNum === safePage ? 'page' : undefined}
                  onClick={() => setPage(pNum)}
                  className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[12px] font-bold tabular-nums transition-colors ${
                    pNum === safePage
                      ? 'bg-brown text-white'
                      : 'border border-line bg-white text-ink hover:bg-tint'
                  }`}
                >
                  {pNum}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-line bg-white px-3 text-[12px] font-bold text-ink hover:bg-tint disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          title={
            filter === 'draft'
              ? 'No draft releases'
              : filter === 'published'
                ? 'No published releases'
                : 'No releases yet'
          }
          description={
            filter === 'all'
              ? 'Upload your first song, video, mixtape, or album to get started.'
              : 'Try switching filters or create a new release.'
          }
          action={
            filter === 'all' ? (
              <button
                type="button"
                onClick={onNewUpload}
                className="inline-flex h-9 cursor-pointer items-center rounded-full bg-brown px-4 text-[13px] font-bold text-white"
              >
                + New Upload
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setPage(1);
                }}
                className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink hover:bg-tint"
              >
                Show all releases
              </button>
            )
          }
        />
      )}
    </section>
  );
}
