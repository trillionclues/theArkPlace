import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'ark-place',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    // Uncomment once the domain is on Cloudflare:
    // domains: ['thearkplace.music', 'www.thearkplace.music'],
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: 'ark-place', id: '3f6b2c1a-8d4e-4b7a-9c21-5e0f1a2b3c4d' }),
      MEDIA: bindings.r2({ name: 'ark-media' }),
      MEDIA_URL: bindings.text('https://media.thearkplace.music'), // not used in local dev
      ACCESS_TEAM_DOMAIN: bindings.text(''), // https://<team>.cloudflareaccess.com
      ACCESS_AUD: bindings.text(''),
      R2_ACCOUNT_ID: bindings.secret(),
      R2_ACCESS_KEY_ID: bindings.secret(),
      R2_SECRET_ACCESS_KEY: bindings.secret(),
    },
  },
});
