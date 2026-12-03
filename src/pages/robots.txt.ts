import type { APIRoute } from 'astro';

import { absoluteUrl, assetPath } from '@/i18n/routes';

export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(assetPath('sitemap-index.xml'))}\n`,
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  );
