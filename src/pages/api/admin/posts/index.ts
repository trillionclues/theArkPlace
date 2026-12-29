import type { APIRoute } from 'astro';
import { desc, eq } from 'drizzle-orm';
import { posts } from '../../../../db/schema';
import {
  checkSameOrigin,
  RELEASE_STATUSES,
  slugify,
  verifyKeyAndContent,
  type ReleaseStatus,
} from '../../../../lib/admin-validation';
import { db } from '../../../../lib/db';

interface PostPayload {
  title?: string;
  body?: string;
  coverKey?: string | null;
  status?: string;
}

export const GET: APIRoute = async () => {
  const rows = await db()
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      body: posts.body,
      coverKey: posts.coverKey,
      status: posts.status,
      publishedAt: posts.publishedAt,
    })
    .from(posts)
    .orderBy(desc(posts.publishedAt), desc(posts.id));

  return Response.json({ posts: rows });
};

export const POST: APIRoute = async ({ request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  let payload: PostPayload;
  try {
    payload = (await request.json()) as PostPayload;
  } catch {
    return Response.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const title = payload.title?.trim() ?? '';
  const bodyText = payload.body?.trim() ?? '';
  const coverKey = payload.coverKey?.trim() || null;
  const status = (payload.status ?? 'draft') as ReleaseStatus;

  if (!title) {
    return Response.json({ error: 'Post title is required.' }, { status: 400 });
  }
  if (!RELEASE_STATUSES.includes(status)) {
    return Response.json({ error: 'Invalid post status.' }, { status: 400 });
  }
  if (status === 'published' && !bodyText) {
    return Response.json({ error: 'Post body is required to publish.' }, { status: 400 });
  }

  const database = db();

  if (coverKey) {
    const check = await verifyKeyAndContent(database, 'cover', coverKey, undefined, undefined, 'posts');
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  }

  const baseSlug = slugify(title);
  let slug = baseSlug;
  let counter = 2;
  while (await database.query.posts.findFirst({ where: eq(posts.slug, slug) })) {
    slug = `${baseSlug}-${counter++}`;
  }

  const [created] = await database
    .insert(posts)
    .values({
      title,
      slug,
      body: bodyText,
      coverKey,
      status,
      publishedAt: status === 'published' ? new Date() : null,
    })
    .returning();

  return Response.json({ post: created }, { status: 201 });
};
