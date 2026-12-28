import React, { type ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({ title, description, action }: Props) {
  return (
    <div className="my-6 flex flex-col items-center justify-center rounded-md border border-line bg-tint/50 px-6 py-10 text-center">
      <span
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-tint text-brown"
        aria-hidden="true"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M9 12h6" strokeLinecap="round" />
        </svg>
      </span>
      <p className="mt-3 font-serif text-[20px] leading-[26px] text-ink">
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-md text-[13px] leading-[19px] text-body">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
