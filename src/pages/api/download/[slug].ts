import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { and, eq, sql } from 'drizzle-orm';
import { dailyStats, releases } from '../../../db/schema';
import { lagosDay } from '../../../lib/date';
import { db } from '../../../lib/db';

export const GET: APIRoute = async ({ params, url }) => {
  const database = db();
  const release = await database.query.releases.findFirst({
    where: and(eq(releases.slug, params.slug!), eq(releases.status, 'published')),
  });
  if (!release) return new Response('Not found', { status: 404 });

  const wantsMp4 = url.searchParams.get('format') === 'mp4';
  const key = wantsMp4 ? release.videoKey : release.audioKey;
  if (!key) return new Response('Not found', { status: 404 });

  const object = await env.MEDIA.get(key);
  if (!object) return new Response('Not found', { status: 404 });

  const day = lagosDay();
  await database
    .update(releases)
    .set({ downloads: sql`${releases.downloads} + 1` })
    .where(eq(releases.id, release.id));

  await database
    .insert(dailyStats)
    .values({ releaseId: release.id, day, plays: 0, downloads: 1 })
    .onConflictDoUpdate({
      target: [dailyStats.releaseId, dailyStats.day],
      set: { downloads: sql`${dailyStats.downloads} + 1` },
    });

  return new Response(object.body, {
    headers: {
      'Content-Type': wantsMp4 ? 'video/mp4' : 'audio/mpeg',
      'Content-Length': String(object.size),
      'Content-Disposition': `attachment; filename="${release.slug}.${wantsMp4 ? 'mp4' : 'mp3'}"`,
    },
  });
};
