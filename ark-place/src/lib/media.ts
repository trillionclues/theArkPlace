import { env } from 'cloudflare:workers';

/** Public address of a file in R2. Local development serves it from /media. */
export const mediaUrl = (key: string) => `${import.meta.env.DEV ? '/media' : env.MEDIA_URL}/${key}`;
