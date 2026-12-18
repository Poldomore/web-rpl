import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { db } from './db';

const COOKIE = 'masakin_admin';
const TTL_MS = 7 * 24 * 3600_000;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && import.meta.env.PROD) throw new Error('AUTH_SECRET is not set');
  return s || 'dev-auth-secret';
}
const mac = (v: string) => crypto.createHmac('sha256', secret()).update(v).digest('hex');

export function startSession(cookies: AstroCookies, adminId: string) {
  const value = `${adminId}.${Date.now() + TTL_MS}`;
  cookies.set(COOKIE, `${value}.${mac(value)}`, {
    httpOnly: true, sameSite: 'lax', secure: import.meta.env.PROD, path: '/', maxAge: TTL_MS / 1000,
  });
}

export function endSession(cookies: AstroCookies) {
  cookies.delete(COOKIE, { path: '/' });
}

/** Checked for every /admin request in src/middleware.ts. */
export function currentAdmin(cookies: AstroCookies) {
  const raw = cookies.get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split('.');
  const expected = mac(`${id}.${exp}`);
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  return (db.prepare('SELECT id, email, name FROM AdminUser WHERE id = ?').get(id) as { id: string; email: string; name: string } | undefined) ?? null;
}
