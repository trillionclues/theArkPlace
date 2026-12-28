import type { APIRoute } from 'astro';
import { eq, ne } from 'drizzle-orm';
import { artists, releases } from '../../../../db/schema';
import {
  checkSameOrigin,
  deleteStoredFile,
  parseYoutubeId,
  RELEASE_STATUSES,
  RELEASE_TYPES,
  slugify,
  verifyKeyAndContent,
  type ReleaseStatus,
  type ReleaseType,
} from '../../../../lib/admin-validation';
import { db } from '../../../../lib/db';

interface UpdatePayload {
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

export const PUT: APIRoute = async ({ params, request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid release ID.' }, { status: 400 });
  }

  const database = db();
  const existing = await database.query.releases.findFirst({ where: eq(releases.id, id) });
  if (!existing) {
    return Response.json({ error: 'Release not found.' }, { status: 404 });
  }

  let body: UpdatePayload;
  try {
    body = (await request.json()) as UpdatePayload;
  } catch {
    return Response.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const title = body.title !== undefined ? body.title.trim() : existing.title;
  const type = (body.type ?? existing.type) as ReleaseType;
  const status = (body.status ?? existing.status) as ReleaseStatus;
  const featured = body.featured !== undefined ? Boolean(body.featured) : existing.featured;
  const style = body.style !== undefined ? body.style?.trim() || null : existing.style;
  const description = body.description !== undefined ? body.description?.trim() || null : existing.description;
  const credits = body.credits !== undefined ? body.credits?.trim() || null : existing.credits;
  const lyrics = body.lyrics !== undefined ? body.lyrics?.trim() || null : existing.lyrics;
  const audioKey = body.audioKey !== undefined ? body.audioKey?.trim() || null : existing.audioKey;
  const coverKey = body.coverKey !== undefined ? body.coverKey?.trim() || null : existing.coverKey;
  const rawVideoKey = body.videoKey !== undefined ? body.videoKey?.trim() || null : existing.videoKey;
  const videoKey = type === 'video' ? rawVideoKey : null;
  const durationSeconds =
    body.durationSeconds !== undefined
      ? typeof body.durationSeconds === 'number' &&
        Number.isFinite(body.durationSeconds) &&
        body.durationSeconds > 0
        ? Math.round(body.durationSeconds)
        : null
      : existing.durationSeconds;

  if (!title) {
    return Response.json({ error: 'Release title is required.' }, { status: 400 });
  }
  if (!RELEASE_TYPES.includes(type)) {
    return Response.json({ error: 'Invalid release type.' }, { status: 400 });
  }
  if (!RELEASE_STATUSES.includes(status)) {
    return Response.json({ error: 'Invalid release status.' }, { status: 400 });
  }

  let youtubeId = existing.youtubeId;
  if (body.youtubeUrl !== undefined) {
    if (body.youtubeUrl && body.youtubeUrl.trim()) {
      const parsed = parseYoutubeId(body.youtubeUrl);
      if (!parsed) {
        return Response.json(
          { error: 'Invalid YouTube link. Use a youtube.com/watch, youtu.be, or /live/ URL.' },
          { status: 400 },
        );
      }
      youtubeId = parsed;
    } else {
      youtubeId = null;
    }
  }

  let artistId =
    body.artistId !== undefined
      ? typeof body.artistId === 'number' && body.artistId > 0
        ? body.artistId
        : null
      : existing.artistId;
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

  let sizeBytes = audioKey ? existing.sizeBytes : null;
  let videoSizeBytes = videoKey ? existing.videoSizeBytes : null;

  if (coverKey) {
    const check = await verifyKeyAndContent(database, 'cover', coverKey, id, existing.coverKey);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  }
  if (audioKey) {
    const check = await verifyKeyAndContent(database, 'audio', audioKey, id, existing.audioKey);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
    if (check.sizeBytes !== undefined) sizeBytes = check.sizeBytes;
  }
  if (videoKey) {
    const check = await verifyKeyAndContent(database, 'video', videoKey, id, existing.videoKey);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
    if (check.sizeBytes !== undefined) videoSizeBytes = check.sizeBytes;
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

  const publishedAt =
    status === 'published' ? existing.publishedAt ?? new Date() : existing.publishedAt;

  if (featured) {
    await database.update(releases).set({ featured: false }).where(ne(releases.id, id));
  }

  // Slug stays unchanged on edit so shared links never break.
  const [updated] = await database
    .update(releases)
    .set({
      artistId: artistId!,
      title,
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
      publishedAt,
    })
    .where(eq(releases.id, id))
    .returning();

  // Delete replaced files only after DB save succeeds.
  if (existing.coverKey && existing.coverKey !== coverKey) {
    await deleteStoredFile(existing.coverKey);
  }
  if (existing.audioKey && existing.audioKey !== audioKey) {
    await deleteStoredFile(existing.audioKey);
  }
  if (existing.videoKey && existing.videoKey !== videoKey) {
    await deleteStoredFile(existing.videoKey);
  }

  return Response.json({ release: updated });
};

export const DELETE: APIRoute = async ({ params, request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid release ID.' }, { status: 400 });
  }

  const database = db();
  const existing = await database.query.releases.findFirst({ where: eq(releases.id, id) });
  if (!existing) {
    return Response.json({ error: 'Release not found.' }, { status: 404 });
  }

  await database.delete(releases).where(eq(releases.id, id));

  await Promise.all([
    deleteStoredFile(existing.coverKey),
    deleteStoredFile(existing.audioKey),
    deleteStoredFile(existing.videoKey),
  ]);

  return Response.json({ deleted: true, id });
};
