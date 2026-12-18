import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';

const COOKIE = 'masakin_admin';
const TTL_MS = 7 * 24 * 3600_000;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET is not set');
  return s || 'dev-auth-secret';
}
const mac = (v: string) => crypto.createHmac('sha256', secret()).update(v).digest('hex');

export async function startSession(adminId: string) {
  const value = `${adminId}.${Date.now() + TTL_MS}`;
  (await cookies()).set(COOKIE, `${value}.${mac(value)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: TTL_MS / 1000,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentAdmin() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split('.');
  const expected = mac(`${id}.${exp}`);
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  return (db.prepare('SELECT id, email, name FROM AdminUser WHERE id = ?').get(id) as { id: string; email: string; name: string } | undefined) ?? null;
}

/** Use in every admin page and server action. */
export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}
