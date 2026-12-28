import type { APIRoute } from 'astro';
import { desc, eq } from 'drizzle-orm';
import { artists, releases } from '../../../../db/schema';
import {
  checkSameOrigin,
  parseYoutubeId,
  RELEASE_STATUSES,
  RELEASE_TYPES,
  slugify,
  verifyKeyAndContent,
  type ReleaseStatus,
  type ReleaseType,
} from '../../../../lib/admin-validation';
import { db } from '../../../../lib/db';

interface ReleasePayload {
  type?: string;
  style?: string | null;
  artistId?: number | null;
  newArtistName?: string | null;
  title?: string;
  audioKey?: string | null;
  coverKey?: string | null;
  videoKey?: string | null;
  youtubeUrl?: string | null;
  description?: string | null;
  credits?: string | null;
  lyrics?: string | null;
  durationSeconds?: number | null;
  status?: string;
  featured?: boolean;
}

export const GET: APIRoute = async () => {
  const database = db();
  const rows = await database
    .select({
      id: releases.id,
      artistId: releases.artistId,
      artistName: artists.name,
      title: releases.title,
      slug: releases.slug,
      type: releases.type,
      style: releases.style,
      audioKey: releases.audioKey,
      coverKey: releases.coverKey,
      videoKey: releases.videoKey,
      youtubeId: releases.youtubeId,
      description: releases.description,
      lyrics: releases.lyrics,
      credits: releases.credits,
      durationSeconds: releases.durationSeconds,
      sizeBytes: releases.sizeBytes,
      videoSizeBytes: releases.videoSizeBytes,
      status: releases.status,
      featured: releases.featured,
      publishedAt: releases.publishedAt,
      plays: releases.plays,
      downloads: releases.downloads,
    })
    .from(releases)
    .innerJoin(artists, eq(releases.artistId, artists.id))
    .orderBy(desc(releases.createdAt), desc(releases.id));

  return Response.json({ releases: rows });
};

export const POST: APIRoute = async ({ request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: ReleasePayload;
  try {
    body = (await request.json()) as ReleasePayload;
  } catch {
    return Response.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const title = body.title?.trim() ?? '';
  const type = body.type as ReleaseType;
  const status = (body.status ?? 'draft') as ReleaseStatus;
  const featured = Boolean(body.featured);
  const style = body.style?.trim() || null;
  const description = body.description?.trim() || null;
  const credits = body.credits?.trim() || null;
  const lyrics = body.lyrics?.trim() || null;
  const audioKey = body.audioKey?.trim() || null;
  const coverKey = body.coverKey?.trim() || null;
  const rawVideoKey = body.videoKey?.trim() || null;
  const videoKey = type === 'video' ? rawVideoKey : null;
  const durationSeconds =
    typeof body.durationSeconds === 'number' && Number.isFinite(body.durationSeconds) && body.durationSeconds > 0
      ? Math.round(body.durationSeconds)
      : null;

  if (!title) {
    return Response.json({ error: 'Release title is required.' }, { status: 400 });
  }
  if (!RELEASE_TYPES.includes(type)) {
    return Response.json({ error: 'Invalid release type.' }, { status: 400 });
  }
  if (!RELEASE_STATUSES.includes(status)) {
    return Response.json({ error: 'Invalid release status.' }, { status: 400 });
  }

  let youtubeId: string | null = null;
  if (body.youtubeUrl && body.youtubeUrl.trim()) {
    youtubeId = parseYoutubeId(body.youtubeUrl);
    if (!youtubeId) {
      return Response.json(
        { error: 'Invalid YouTube link. Use a youtube.com/watch, youtu.be, or /live/ URL.' },
        { status: 400 },
      );
    }
  }

  const database = db();

  let artistId = typeof body.artistId === 'number' && body.artistId > 0 ? body.artistId : null;
  const newArtistName = body.newArtistName?.trim() ?? '';
  if (!artistId && !newArtistName) {
    return Response.json({ error: 'Select an artist or enter a new artist name.' }, { status: 400 });
  }

  if (status === 'published') {
    if (!coverKey) {
      return Response.json({ error: 'Cover art is required to publish.' }, { status: 400 });
    }
    if ((type === 'song' || type === 'album' || type === 'mixtape') && !audioKey) {
      return Response.json({ error: 'An MP3 upload is required to publish this release type.' }, { status: 400 });
    }
    if (type === 'video' && !youtubeId) {
      return Response.json({ error: 'A valid YouTube link is required to publish a video.' }, { status: 400 });
    }
  }

  let sizeBytes: number | null = null;
  let videoSizeBytes: number | null = null;

  if (coverKey) {
    const check = await verifyKeyAndContent(database, 'cover', coverKey);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  }
  if (audioKey) {
    const check = await verifyKeyAndContent(database, 'audio', audioKey);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
    sizeBytes = check.sizeBytes ?? null;
  }
  if (videoKey) {
    const check = await verifyKeyAndContent(database, 'video', videoKey);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
    videoSizeBytes = check.sizeBytes ?? null;
  }

  if (!artistId && newArtistName) {
    const baseArtistSlug = slugify(newArtistName);
    let artistSlug = baseArtistSlug;
    let suffix = 2;
    while (await database.query.artists.findFirst({ where: eq(artists.slug, artistSlug) })) {
      artistSlug = `${baseArtistSlug}-${suffix++}`;
    }
    const [createdArtist] = await database
      .insert(artists)
      .values({ name: newArtistName, slug: artistSlug })
      .returning();
    artistId = createdArtist.id;
  } else if (artistId) {
    const existingArtist = await database.query.artists.findFirst({ where: eq(artists.id, artistId) });
    if (!existingArtist) {
      return Response.json({ error: 'Selected artist was not found.' }, { status: 400 });
    }
  }

  const baseSlug = slugify(title);
  let slug = baseSlug;
  let counter = 2;
  while (await database.query.releases.findFirst({ where: eq(releases.slug, slug) })) {
    slug = `${baseSlug}-${counter++}`;
  }

  if (featured) {
    await database.update(releases).set({ featured: false });
  }

  const [created] = await database
    .insert(releases)
    .values({
      artistId: artistId!,
      title,
      slug,
      type,
      style,
      audioKey,
      coverKey,
      videoKey,
      youtubeId,
      description,
      lyrics,
      credits,
      durationSeconds,
      sizeBytes,
      videoSizeBytes,
      status,
      featured,
      publishedAt: status === 'published' ? new Date() : null,
    })
    .returning();

  return Response.json({ release: created }, { status: 201 });
};
