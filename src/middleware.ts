import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const isAdminPath = (p: string) => /^\/(api\/)?admin(\/|$)/i.test(p);

export const onRequest = defineMiddleware(async ({ request, url }, next) => {
  if (!isAdminPath(url.pathname) || import.meta.env.DEV) return next();

  // Fail closed: no configuration or no token means no access.
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) {
    return new Response('Forbidden', { status: 403 });
  }
  try {
    const jwks = createRemoteJWKSet(new URL(`${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
    await jwtVerify(token, jwks, { issuer: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUD });
  } catch {
    return new Response('Forbidden', { status: 403 });
  }
  return next();
});
