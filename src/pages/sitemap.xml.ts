import type { APIRoute } from 'astro';
import { generateSitemap } from 'react-ssr-seo-toolkit/sitemap';
import { SITE_URL } from '../lib/seo';

export const prerender = true;

export const GET: APIRoute = () => {
  const sitemap = generateSitemap({
    baseUrl: SITE_URL,
    routes: [{ path: '/', priority: 1, changefreq: 'weekly' }],
  });

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
