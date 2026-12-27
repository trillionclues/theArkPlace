import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { and, eq, sql } from 'drizzle-orm';
import { releases } from '../../../db/schema';
import { db } from '../../../lib/db';

export const GET: APIRoute = async ({ params }) => {
  const release = await db().query.releases.findFirst({
    where: and(eq(releases.slug, params.slug!), eq(releases.status, 'published')),
  });
  if (!release?.audioKey) return new Response('Not found', { status: 404 });

  const object = await env.MEDIA.get(release.audioKey);
  if (!object) return new Response('Not found', { status: 404 });

  await db().update(releases).set({ downloads: sql`${releases.downloads} + 1` }).where(eq(releases.id, release.id));

  return new Response(object.body, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(object.size),
      'Content-Disposition': `attachment; filename="${release.slug}.mp3"`,
    },
  });
};
