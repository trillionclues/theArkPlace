import React from 'react';

interface Props {
  isDev: boolean;
  activeSection?: 'releases' | 'gist';
  onNewUpload?: () => void;
}

export default function AdminHeader({ isDev, activeSection = 'releases', onNewUpload }: Props) {
  return (
    <header className="w-full bg-ink text-cream">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex items-center gap-6 md:gap-10">
          <a href="/admin" className="inline-flex items-center gap-2.5 text-cream no-underline">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-peach text-ink"
              aria-hidden="true"
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                <rect x="2.5" y="7" width="2" height="6" rx="1" fill="currentColor" />
                <rect x="6" y="4.5" width="2" height="11" rx="1" fill="currentColor" />
                <rect x="9.5" y="2.5" width="2" height="15" rx="1" fill="currentColor" />
                <rect x="13" y="5.5" width="2" height="9" rx="1" fill="currentColor" />
                <rect x="16.5" y="7.5" width="2" height="5" rx="1" fill="currentColor" />
              </svg>
            </span>
            <span className="font-serif text-[17px] leading-none text-cream md:text-[19px]">
              The Ark Place &middot; Admin
            </span>
          </a>

          <nav aria-label="Admin navigation" className="hidden items-center gap-6 md:flex">
            {onNewUpload ? (
              <button
                type="button"
                onClick={onNewUpload}
                className="cursor-pointer bg-transparent text-[13px] font-bold text-peach hover:underline"
              >
                Upload Studio
              </button>
            ) : (
              <a href="/admin" className="text-[13px] font-bold text-cream/80 no-underline hover:text-cream">
                Upload Studio
              </a>
            )}
            <a
              href="/admin#manage-catalog"
              className={`text-[13px] font-bold no-underline ${
                activeSection === 'releases' ? 'text-peach' : 'text-cream/80 hover:text-cream'
              }`}
            >
              Manage Catalog
            </a>
            <a
              href="/admin/gist"
              className={`text-[13px] font-bold no-underline ${
                activeSection === 'gist' ? 'text-peach' : 'text-cream/80 hover:text-cream'
              }`}
            >
              Lyrics &amp; Gist
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/"
            className="inline-flex h-9 items-center rounded-full border border-dark-line px-3.5 text-[12px] font-bold text-cream no-underline hover:border-peach hover:text-peach"
          >
            View Site
          </a>
          {isDev ? (
            <span className="hidden rounded-full bg-dark-line px-3 py-1 text-[11px] font-bold text-cream/75 sm:inline-block">
              Local Dev
            </span>
          ) : (
            <a
              href="/cdn-cgi/access/logout"
              className="inline-flex h-9 items-center rounded-full px-3 text-[12px] font-bold text-cream/80 no-underline hover:text-peach"
            >
              Sign Out
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
