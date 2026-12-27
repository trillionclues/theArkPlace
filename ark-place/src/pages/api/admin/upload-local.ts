import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const PUT: APIRoute = async ({ request, url }) => {
  if (!import.meta.env.DEV) return new Response('Not found', { status: 404 });
  const key = url.searchParams.get('key');
  if (!key) return new Response('Missing key', { status: 400 });
  await env.MEDIA.put(key, await request.arrayBuffer(), {
    httpMetadata: { contentType: request.headers.get('content-type') ?? 'application/octet-stream' },
  });
  return new Response(null, { status: 204 });
};
