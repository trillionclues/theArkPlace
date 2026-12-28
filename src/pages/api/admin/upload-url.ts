import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { AwsClient } from 'aws4fetch';

const ALLOWED: Record<string, { ext: string; folder: string; maxBytes: number }> = {
  'audio/mpeg': { ext: 'mp3', folder: 'audio', maxBytes: 100 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', folder: 'videos', maxBytes: 500 * 1024 * 1024 },
  'image/jpeg': { ext: 'jpg', folder: 'covers', maxBytes: 5 * 1024 * 1024 },
  'image/png': { ext: 'png', folder: 'covers', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { ext: 'webp', folder: 'covers', maxBytes: 5 * 1024 * 1024 },
};

export const POST: APIRoute = async ({ request, url }) => {
  const origin = request.headers.get('origin');
  if (!origin || origin !== url.origin) {
    return new Response('Forbidden', { status: 403 });
  }

  let body: { contentType?: string; sizeBytes?: number };
  try {
    body = (await request.json()) as { contentType?: string; sizeBytes?: number };
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  const rule = body.contentType ? ALLOWED[body.contentType] : undefined;
  if (!rule) return new Response('Unsupported file type', { status: 400 });

  if (typeof body.sizeBytes === 'number' && (body.sizeBytes <= 0 || body.sizeBytes > rule.maxBytes)) {
    return new Response('File exceeds size limit', { status: 400 });
  }

  const key = `${rule.folder}/${crypto.randomUUID()}.${rule.ext}`;

  // R2's S3 API is not available locally, so dev uploads go through the Worker.
  if (import.meta.env.DEV) return Response.json({ key, url: `/api/admin/upload-local?key=${key}` });

  const client = new AwsClient({
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    service: 's3',
    region: 'auto',
  });
  const target = new URL(`https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/ark-media/${key}`);
  target.searchParams.set('X-Amz-Expires', '600');
  const signed = await client.sign(
    new Request(target, { method: 'PUT', headers: { 'Content-Type': body.contentType! } }),
    { aws: { signQuery: true, allHeaders: true } },
  );
  return Response.json({ key, url: signed.url });
};
