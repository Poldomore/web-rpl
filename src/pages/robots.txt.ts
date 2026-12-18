import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const base = process.env.SITE_URL || 'http://localhost:3000';
  const disallow = ['/admin', '/api', '/bayar', '/berhasil', '/checkout', '/sandbox'].map((p) => `Disallow: ${p}`).join('\n');
  return new Response(`User-Agent: *\n${disallow}\n\nSitemap: ${base}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain' } });
};
