import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = process.env.SITE_URL || 'http://localhost:3000';
  return { rules: { userAgent: '*', disallow: ['/admin', '/api', '/bayar', '/berhasil', '/checkout', '/sandbox'] }, sitemap: base + '/sitemap.xml' };
}
