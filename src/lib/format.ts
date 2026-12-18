// Client-safe helpers. Dates for delivery are plain 'YYYY-MM-DD' strings in WIB.

export const rupiah = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

export function todayWIB() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

export function addDays(ymd: string, days: number) {
  const d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 'YYYY-MM-DD' → "Jumat, 4 Desember 2026" */
export function formatDate(ymd: string) {
  return new Date(ymd + 'T00:00:00Z').toLocaleDateString('id-ID', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

/** ISO timestamp → "18 Des 2026, 21.05" in WIB */
export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

/** Accepts 08…, +628…, 628… (spaces/dashes ignored). Returns 628… or null. */
export function normalizePhone(raw: string) {
  let p = raw.replace(/[\s\-().]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('08')) p = '62' + p.slice(1);
  return /^628\d{7,12}$/.test(p) ? p : null;
}

export const SCHEME_LABEL = { ONE_TIME: 'Satu waktu', CONTRACT: 'Kontrak 1 bulan' } as const;
export const PAYMENT_LABEL = { DP_50: 'DP 50%', FULL: 'Lunas' } as const;
export const STATUS_LABEL = {
  PENDING_PAYMENT: 'Menunggu bayar', DP_PAID: 'DP 50%', PAID_FULL: 'Lunas', EXPIRED: 'Kedaluwarsa', CANCELLED: 'Dibatalkan',
} as const;
export const METHOD_LABEL = { QRIS: 'QRIS', GOPAY: 'GoPay', OVO: 'OVO', DANA: 'DANA', SHOPEEPAY: 'ShopeePay' } as const;
export type PayMethod = keyof typeof METHOD_LABEL;
