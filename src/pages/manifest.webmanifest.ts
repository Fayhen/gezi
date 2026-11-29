import type { APIRoute } from 'astro';
import { BRAND_HANZI, BRAND_NAME } from '../i18n/brand';
import { assetPath } from '../i18n/routes';
import { THEME_COLORS } from '../styles/theme-colors';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: `${BRAND_NAME} ${BRAND_HANZI}`,
      short_name: BRAND_NAME,
      start_url: assetPath(''),
      scope: assetPath(''),
      display: 'standalone',
      background_color: THEME_COLORS.light,
      theme_color: THEME_COLORS.light,
      icons: [
        { src: assetPath('icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
        { src: assetPath('icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
        { src: assetPath('favicon.svg'), sizes: 'any', type: 'image/svg+xml' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
