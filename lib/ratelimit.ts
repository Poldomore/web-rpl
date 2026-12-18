// shortcut: in-memory fixed window, per server process; use Redis/Upstash if running several instances.
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  return ++h.count > max;
}

export const clientIp = (headers: Headers) => headers.get('x-forwarded-for')?.split(',')[0].trim() || headers.get('x-real-ip') || 'local';
