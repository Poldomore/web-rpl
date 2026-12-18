import type { MetadataRoute } from 'next';
import { activePackages } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL || 'http://localhost:3000';
  return [
    { url: base + '/' },
    { url: base + '/paket' },
    ...activePackages().map((p) => ({ url: `${base}/paket/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
