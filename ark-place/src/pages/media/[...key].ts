import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

// Local development only. In production MEDIA_URL points at the R2 custom domain.
export const GET: APIRoute = async ({ params }) => {
  const object = await env.MEDIA.get(params.key!);
  if (!object) return new Response('Not found', { status: 404 });
  return new Response(object.body, {
    headers: { 'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream' },
  });
};
