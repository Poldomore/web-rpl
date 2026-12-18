import type { APIRoute } from 'astro';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from '@/lib/db';

const TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

// shortcut: photos live on local disk; move to S3/R2/Cloudinary + CDN (PRD §8.3) before running more than one server.
export const GET: APIRoute = async ({ params }) => {
  const name = path.basename(params.name!);
  const type = TYPES[path.extname(name).toLowerCase()];
  if (!type) return new Response('Not found', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(DATA_DIR, 'uploads', name));
    return new Response(buf, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
};
