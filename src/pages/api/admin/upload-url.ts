import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { AwsClient } from 'aws4fetch';

const ALLOWED: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const POST: APIRoute = async ({ request }) => {
  const { contentType } = (await request.json()) as { contentType?: string };
  const ext = contentType && ALLOWED[contentType];
  if (!ext) return new Response('Unsupported file type', { status: 400 });

  const folder = ext === 'mp3' ? 'audio' : 'covers';
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;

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
  const signed = await client.sign(new Request(target, { method: 'PUT', headers: { 'Content-Type': contentType } }), {
    aws: { signQuery: true, allHeaders: true },
  });
  return Response.json({ key, url: signed.url });
};
