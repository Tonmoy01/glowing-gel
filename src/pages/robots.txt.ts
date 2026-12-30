import type { APIRoute } from 'astro';
import { generateRobots } from 'react-ssr-seo-toolkit/sitemap';
import { SITE_URL } from '../lib/seo';

export const prerender = true;

export const GET: APIRoute = () => {
  const robots = generateRobots({
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  });

  return new Response(robots, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
