import { env } from 'cloudflare:workers';
import { and, eq, ne, or } from 'drizzle-orm';
import { posts, releases } from '../db/schema';
import type { db as getDb } from './db';

export const RELEASE_TYPES = ['song', 'video', 'mixtape', 'album'] as const;
export type ReleaseType = (typeof RELEASE_TYPES)[number];

export const RELEASE_STATUSES = ['draft', 'published'] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

export const MAX_BYTES = {
  audio: 100 * 1024 * 1024,
  video: 500 * 1024 * 1024,
  cover: 5 * 1024 * 1024,
} as const;

const KEY_PATTERNS = {
  audio: /^audio\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp3$/,
  cover: /^covers\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/,
  video: /^videos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp4$/,
} as const;

export const checkSameOrigin = (request: Request, url: URL): boolean => {
  const origin = request.headers.get('origin');
  return Boolean(origin && origin === url.origin);
};

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'release';

export const parseYoutubeId = (raw: string | null | undefined): string | null => {
  if (!raw) return null;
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

const hasMagicBytes = (kind: 'audio' | 'cover' | 'video', key: string, bytes: Uint8Array): boolean => {
  if (bytes.length < 12) return false;

  if (kind === 'audio') {
    const isId3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
    const isMpegFrame = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
    return isId3 || isMpegFrame;
  }

  if (kind === 'video') {
    return (
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    );
  }

  if (key.endsWith('.jpg')) {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (key.endsWith('.png')) {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (key.endsWith('.webp')) {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
};

export const verifyKeyAndContent = async (
  database: ReturnType<typeof getDb>,
  kind: 'audio' | 'cover' | 'video',
  key: string,
  existingId?: number,
  unchangedExistingKey?: string | null,
  ownerTable: 'releases' | 'posts' = 'releases',
): Promise<{ ok: true; sizeBytes?: number } | { ok: false; error: string }> => {
  if (unchangedExistingKey && key === unchangedExistingKey) {
    return { ok: true };
  }

  if (!KEY_PATTERNS[kind].test(key)) {
    return { ok: false, error: `Invalid ${kind} file key format.` };
  }

  const releaseFilter = or(
    eq(releases.audioKey, key),
    eq(releases.coverKey, key),
    eq(releases.videoKey, key),
  );
  const dupRelease = await database
    .select({ id: releases.id })
    .from(releases)
    .where(
      ownerTable === 'releases' && existingId
        ? and(ne(releases.id, existingId), releaseFilter)
        : releaseFilter,
    )
    .limit(1);

  if (dupRelease.length > 0) {
    return { ok: false, error: `This ${kind} file is already attached to another release.` };
  }

  if (kind === 'cover') {
    const dupPost = await database
      .select({ id: posts.id })
      .from(posts)
      .where(
        ownerTable === 'posts' && existingId
          ? and(ne(posts.id, existingId), eq(posts.coverKey, key))
          : eq(posts.coverKey, key),
      )
      .limit(1);

    if (dupPost.length > 0) {
      return { ok: false, error: 'This cover file is already attached to another post.' };
    }
  }

  const head = await env.MEDIA.head(key);
  if (!head) {
    return { ok: false, error: `Uploaded ${kind} file was not found in storage.` };
  }

  if (head.size <= 0 || head.size > MAX_BYTES[kind]) {
    await env.MEDIA.delete(key);
    return { ok: false, error: `Uploaded ${kind} file exceeds the allowed size limit.` };
  }

  const slice = await env.MEDIA.get(key, { range: { offset: 0, length: 16 } });
  const headerBytes = slice ? new Uint8Array(await slice.arrayBuffer()).subarray(0, 16) : new Uint8Array(0);
  if (!hasMagicBytes(kind, key, headerBytes)) {
    await env.MEDIA.delete(key);
    return { ok: false, error: `Uploaded ${kind} file content does not match its file type.` };
  }

  return { ok: true, sizeBytes: head.size };
};

export const deleteStoredFile = async (key: string | null | undefined): Promise<void> => {
  if (!key || key.startsWith('/mock/')) return;
  try {
    await env.MEDIA.delete(key);
  } catch {
    // Ignore missing object during cleanup
  }
};

export const deleteStoredFileIfUnused = async (
  database: ReturnType<typeof getDb>,
  key: string | null | undefined,
): Promise<void> => {
  if (!key || key.startsWith('/mock/')) return;

  const usedInReleases = await database
    .select({ id: releases.id })
    .from(releases)
    .where(or(eq(releases.audioKey, key), eq(releases.coverKey, key), eq(releases.videoKey, key)))
    .limit(1);
  if (usedInReleases.length > 0) return;

  const usedInPosts = await database
    .select({ id: posts.id })
    .from(posts)
    .where(eq(posts.coverKey, key))
    .limit(1);
  if (usedInPosts.length > 0) return;

  await deleteStoredFile(key);
};
