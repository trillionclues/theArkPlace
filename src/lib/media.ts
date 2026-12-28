import { env } from 'cloudflare:workers';

/** Public address of a file in R2. Paths starting with "/" pass through as-is. */
export const mediaUrl = (key: string) =>
  key.startsWith('/') ? key : `${import.meta.env.DEV ? '/media' : env.MEDIA_URL}/${key}`;
