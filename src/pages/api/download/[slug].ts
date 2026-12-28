import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { and, eq, sql } from 'drizzle-orm';
import { releases } from '../../../db/schema';
import { db } from '../../../lib/db';

export const GET: APIRoute = async ({ params, url }) => {
  const release = await db().query.releases.findFirst({
    where: and(eq(releases.slug, params.slug!), eq(releases.status, 'published')),
  });
  if (!release) return new Response('Not found', { status: 404 });

  const wantsMp4 = url.searchParams.get('format') === 'mp4';
  const key = wantsMp4 ? release.videoKey : release.audioKey;
  if (!key) return new Response('Not found', { status: 404 });

  const object = await env.MEDIA.get(key);
  if (!object) return new Response('Not found', { status: 404 });

  await db().update(releases).set({ downloads: sql`${releases.downloads} + 1` }).where(eq(releases.id, release.id));

  return new Response(object.body, {
    headers: {
      'Content-Type': wantsMp4 ? 'video/mp4' : 'audio/mpeg',
      'Content-Length': String(object.size),
      'Content-Disposition': `attachment; filename="${release.slug}.${wantsMp4 ? 'mp4' : 'mp3'}"`,
    },
  });
};
