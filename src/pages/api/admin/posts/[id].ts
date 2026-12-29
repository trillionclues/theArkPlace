import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { posts } from '../../../../db/schema';
import {
  checkSameOrigin,
  deleteStoredFileIfUnused,
  RELEASE_STATUSES,
  verifyKeyAndContent,
  type ReleaseStatus,
} from '../../../../lib/admin-validation';
import { db } from '../../../../lib/db';

interface PostUpdatePayload {
  title?: string;
  body?: string;
  coverKey?: string | null;
  status?: string;
}

export const PUT: APIRoute = async ({ params, request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid post ID.' }, { status: 400 });
  }

  const database = db();
  const existing = await database.query.posts.findFirst({ where: eq(posts.id, id) });
  if (!existing) {
    return Response.json({ error: 'Post not found.' }, { status: 404 });
  }

  let payload: PostUpdatePayload;
  try {
    payload = (await request.json()) as PostUpdatePayload;
  } catch {
    return Response.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const title = payload.title !== undefined ? payload.title.trim() : existing.title;
  const bodyText = payload.body !== undefined ? payload.body.trim() : existing.body;
  const coverKey = payload.coverKey !== undefined ? payload.coverKey?.trim() || null : existing.coverKey;
  const status = (payload.status ?? existing.status) as ReleaseStatus;

  if (!title) {
    return Response.json({ error: 'Post title is required.' }, { status: 400 });
  }
  if (!RELEASE_STATUSES.includes(status)) {
    return Response.json({ error: 'Invalid post status.' }, { status: 400 });
  }
  if (status === 'published' && !bodyText) {
    return Response.json({ error: 'Post body is required to publish.' }, { status: 400 });
  }

  if (coverKey) {
    const check = await verifyKeyAndContent(
      database,
      'cover',
      coverKey,
      id,
      existing.coverKey,
      'posts',
    );
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  }

  const publishedAt =
    status === 'published' ? existing.publishedAt ?? new Date() : existing.publishedAt;

  // Slug stays unchanged on edit so shared links never break.
  const [updated] = await database
    .update(posts)
    .set({
      title,
      body: bodyText,
      coverKey,
      status,
      publishedAt,
    })
    .where(eq(posts.id, id))
    .returning();

  if (existing.coverKey && existing.coverKey !== coverKey) {
    await deleteStoredFileIfUnused(database, existing.coverKey);
  }

  return Response.json({ post: updated });
};

export const DELETE: APIRoute = async ({ params, request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid post ID.' }, { status: 400 });
  }

  const database = db();
  const existing = await database.query.posts.findFirst({ where: eq(posts.id, id) });
  if (!existing) {
    return Response.json({ error: 'Post not found.' }, { status: 404 });
  }

  await database.delete(posts).where(eq(posts.id, id));
  await deleteStoredFileIfUnused(database, existing.coverKey);

  return Response.json({ deleted: true, id });
};
