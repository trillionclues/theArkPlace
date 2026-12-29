import type { APIRoute } from 'astro';
import { and, eq, sql } from 'drizzle-orm';
import { dailyStats, releases } from '../../../db/schema';
import { checkSameOrigin } from '../../../lib/admin-validation';
import { lagosDay } from '../../../lib/date';
import { db } from '../../../lib/db';

export const POST: APIRoute = async ({ params, request, url }) => {
  if (!checkSameOrigin(request, url)) {
    return new Response('Forbidden', { status: 403 });
  }

  const slug = params.slug?.trim();
  if (!slug) return new Response('Not found', { status: 404 });

  const database = db();
  const release = await database.query.releases.findFirst({
    where: and(eq(releases.slug, slug), eq(releases.status, 'published')),
  });
  if (!release) return new Response('Not found', { status: 404 });

  const day = lagosDay();

  await database
    .update(releases)
    .set({ plays: sql`${releases.plays} + 1` })
    .where(eq(releases.id, release.id));

  await database
    .insert(dailyStats)
    .values({ releaseId: release.id, day, plays: 1, downloads: 0 })
    .onConflictDoUpdate({
      target: [dailyStats.releaseId, dailyStats.day],
      set: { plays: sql`${dailyStats.plays} + 1` },
    });

  return Response.json({ ok: true });
};
