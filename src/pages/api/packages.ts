import type { APIRoute } from 'astro';
import { db, type Package } from '@/lib/db';

/** Current price of the given active packages, for cart/checkout re-validation (PRD K-8). */
export const GET: APIRoute = async ({ request: req }) => {
  const ids = (new URL(req.url).searchParams.get('ids') || '').split(',').filter(Boolean).slice(0, 50);
  if (!ids.length) return Response.json([]);
  const rows = db.prepare(`SELECT id, slug, name, imageUrl, pricePerPortion, contractPricePerPortion FROM Package
    WHERE isActive = 1 AND archivedAt IS NULL AND id IN (${ids.map(() => '?').join(',')})`).all(...ids) as Package[];
  return Response.json(rows);
};
