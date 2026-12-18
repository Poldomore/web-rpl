import type { APIRoute } from 'astro';
import { activePackages } from '@/lib/db';

export const GET: APIRoute = () => {
  const base = process.env.SITE_URL || 'http://localhost:3000';
  const urls = [
    `<url><loc>${base}/</loc></url>`,
    `<url><loc>${base}/paket</loc></url>`,
    ...activePackages().map((p) => `<url><loc>${base}/paket/${p.slug}</loc><lastmod>${p.updatedAt}</lastmod></url>`),
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
