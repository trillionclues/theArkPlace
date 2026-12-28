import React from 'react';

interface Props {
  plays: number;
  downloads: number;
  published: number;
  drafts: number;
}

export default function AdminStats({ plays, downloads, published, drafts }: Props) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-6 border-b border-line pb-6 lg:grid-cols-4">
      <div>
        <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
          All-Time Plays
        </p>
        <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
          {plays.toLocaleString()}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
          All-Time Downloads (MP3 + MP4)
        </p>
        <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
          {downloads.toLocaleString()}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
          Published Releases
        </p>
        <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
          {published}
        </p>
      </div>
      <div>
        <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
          Drafts
        </p>
        <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
          {drafts}
        </p>
      </div>
    </div>
  );
}
