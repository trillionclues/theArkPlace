export interface AdminArtist {
  id: number;
  name: string;
  slug: string;
}

export interface AdminRelease {
  id: number;
  artistId: number;
  artistName: string;
  title: string;
  slug: string;
  type: 'song' | 'video' | 'mixtape' | 'album';
  style: string | null;
  audioKey: string | null;
  coverKey: string | null;
  videoKey: string | null;
  youtubeId: string | null;
  description: string | null;
  lyrics: string | null;
  credits: string | null;
  durationSeconds: number | null;
  sizeBytes: number | null;
  videoSizeBytes: number | null;
  status: 'draft' | 'published';
  featured: boolean;
  plays: number;
  downloads: number;
}

export interface FieldErrors {
  title?: string;
  newArtistName?: string;
  cover?: string;
  audio?: string;
  youtube?: string;
}

export const PAGE_SIZE = 5;

export const MAX_SIZES = {
  audio: 100 * 1024 * 1024,
  video: 500 * 1024 * 1024,
  cover: 5 * 1024 * 1024,
} as const;

export const TYPE_OPTIONS = [
  { value: 'song', label: 'Song' },
  { value: 'video', label: 'Video / Concert' },
  { value: 'mixtape', label: 'Mixtape' },
  { value: 'album', label: 'Album' },
];

export const STYLE_OPTIONS = [
  { value: 'Worship', label: 'Worship' },
  { value: 'Praise', label: 'Praise' },
  { value: 'Acoustic', label: 'Acoustic' },
  { value: 'Highlife', label: 'Highlife' },
  { value: 'Choir', label: 'Choir' },
  { value: 'Contemporary', label: 'Contemporary' },
];

export const formatDuration = (seconds: number | null): string => {
  if (!seconds || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const formatBytes = (bytes: number | null): string => {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const extractYoutubeIdClient = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname === '/watch') {
        const id = u.searchParams.get('v');
        return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
      }
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts[0] === 'live' && parts[1] && /^[A-Za-z0-9_-]{11}$/.test(parts[1])) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
};

export const readMediaDuration = (file: File, kind: 'audio' | 'video'): Promise<number | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(kind);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      const d = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : null;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    el.src = url;
  });

export const previewMediaUrl = (key: string | null): string | null => {
  if (!key) return null;
  if (key.startsWith('/')) return key;
  return `/media/${key}`;
};
