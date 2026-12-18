import fs from 'node:fs/promises';
import path from 'node:path';
import type { AstroCookies } from 'astro';
import { db, uid, nowIso, DATA_DIR, type PurchaseOrder } from './db';
import { startSession } from './auth';
import { verifyPassword } from './password';
import { rateLimited, clientIp } from './ratelimit';
import { normalizePhone } from './format';

/*
 * Admin form handlers (were Next.js server actions). Each returns an error message, or null on success;
 * the page that received the POST shows the error or redirects. Admin access is enforced in src/middleware.ts.
 */
type Err = string | null;
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export function login(fd: FormData, headers: Headers, cookies: AstroCookies): Err {
  if (rateLimited('login:' + clientIp(headers), 5, 15 * 60_000)) return 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.';
  const admin = db.prepare('SELECT id, passwordHash FROM AdminUser WHERE email = ?').get(s(fd, 'email').toLowerCase()) as { id: string; passwordHash: string } | undefined;
  if (!admin || !verifyPassword(s(fd, 'password'), admin.passwordHash)) return 'Email atau password salah.';
  startSession(cookies, admin.id);
  return null;
}

// ---------- Paket ----------
const IMG_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const slugify = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'paket';

function uniqueSlug(name: string) {
  const base = slugify(name);
  let slug = base;
  for (let n = 2; db.prepare('SELECT 1 FROM Package WHERE slug = ?').get(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const toRupiah = (v: string) => (v === '' ? null : Number(v.replace(/[^\d]/g, '')));

export async function savePackage(fd: FormData): Promise<Err> {
  const id = s(fd, 'id');
  const name = s(fd, 'name');
  const category = s(fd, 'category');
  const description = s(fd, 'description');
  const contents = s(fd, 'contents').split('\n').map((x) => x.trim()).filter(Boolean);
  const price = toRupiah(s(fd, 'pricePerPortion'));
  const contractPrice = toRupiah(s(fd, 'contractPricePerPortion'));
  const sortOrder = parseInt(s(fd, 'sortOrder')) || 0;
  const isActive = fd.get('isActive') === 'on' ? 1 : 0;
  const isFeatured = fd.get('isFeatured') === 'on' ? 1 : 0;

  if (name.length < 2 || name.length > 80) return 'Nama paket wajib diisi (2–80 karakter).';
  if (!category || category.length > 40) return 'Kategori wajib diisi (maks. 40 karakter).';
  if (!contents.length) return 'Isi paket minimal satu baris.';
  if (!price || price < 1000) return 'Harga per porsi minimal Rp1.000.';
  if (contractPrice !== null && contractPrice < 1000) return 'Harga kontrak minimal Rp1.000, atau kosongkan.';

  let imageUrl: string | undefined;
  const file = fd.get('image');
  if (file instanceof File && file.size > 0) {
    const ext = IMG_TYPES[file.type];
    if (!ext) return 'Foto harus JPG, PNG, atau WebP.';
    if (file.size > 3 * 1024 * 1024) return 'Ukuran foto maksimal 3 MB.';
    const fileName = uid() + ext;
    await fs.mkdir(path.join(DATA_DIR, 'uploads'), { recursive: true });
    await fs.writeFile(path.join(DATA_DIR, 'uploads', fileName), Buffer.from(await file.arrayBuffer()));
    imageUrl = `/api/uploads/${fileName}`;
  }

  const now = nowIso();
  const row = { name, category, description, contents: JSON.stringify(contents), price, contractPrice, sortOrder, isActive, isFeatured, now };
  if (id) {
    const res = db.prepare(`UPDATE Package SET name=@name, category=@category, description=@description, contents=@contents, pricePerPortion=@price,
      contractPricePerPortion=@contractPrice, sortOrder=@sortOrder, isActive=@isActive, isFeatured=@isFeatured, updatedAt=@now
      ${imageUrl ? ', imageUrl=@imageUrl' : ''} WHERE id=@id`).run({ ...row, id, ...(imageUrl ? { imageUrl } : {}) });
    if (!res.changes) return 'Paket tidak ditemukan.';
  } else {
    if (!imageUrl) return 'Foto paket wajib diunggah.';
    db.prepare(`INSERT INTO Package (id,slug,name,category,description,contents,imageUrl,pricePerPortion,contractPricePerPortion,isActive,isFeatured,sortOrder,createdAt,updatedAt)
      VALUES (@id,@slug,@name,@category,@description,@contents,@imageUrl,@price,@contractPrice,@isActive,@isFeatured,@sortOrder,@now,@now)`)
      .run({ ...row, id: uid(), slug: uniqueSlug(name), imageUrl });
  }
  return null;
}

export function archivePackage(fd: FormData) {
  const id = s(fd, 'id');
  const archive = s(fd, 'archive') === '1';
  db.prepare('UPDATE Package SET archivedAt = ?, isActive = CASE WHEN ? THEN 0 ELSE isActive END, updatedAt = ? WHERE id = ?')
    .run(archive ? nowIso() : null, archive ? 1 : 0, nowIso(), id);
}

export function deletePackage(fd: FormData) {
  const id = s(fd, 'id');
  // PRD A-6: packages used in a PO are only ever archived.
  if (!db.prepare('SELECT 1 FROM PurchaseOrderItem WHERE packageId = ?').get(id)) db.prepare('DELETE FROM Package WHERE id = ?').run(id);
}

// ---------- PO ----------
export function markPaid(fd: FormData, adminId: string): Err {
  const poNumber = s(fd, 'poNumber');
  if (fd.get('confirm') !== 'on') return 'Centang konfirmasi dulu.';
  db.transaction(() => {
    const po = db.prepare('SELECT * FROM PurchaseOrder WHERE poNumber = ?').get(poNumber) as PurchaseOrder | undefined;
    if (!po || po.status !== 'DP_PAID') return;
    const now = nowIso();
    // The settlement is recorded as a manual transaction so revenue and history stay complete.
    db.prepare(`INSERT INTO PaymentTransaction (id,purchaseOrderId,gateway,gatewayRef,method,amount,status,paidAt,createdAt) VALUES (?,?,?,?,?,?,?,?,?)`)
      .run(uid(), po.id, 'manual', 'MANUAL-' + uid().slice(0, 8), 'MANUAL', po.grandTotal - po.amountPaid, 'PAID', now, now);
    db.prepare(`UPDATE PurchaseOrder SET status='PAID_FULL', amountPaid=grandTotal, markedPaidBy=?, markedPaidAt=?, updatedAt=? WHERE id=?`).run(adminId, now, now, po.id);
  })();
  return null;
}

export function cancelPO(fd: FormData): Err {
  const poNumber = s(fd, 'poNumber');
  const reason = s(fd, 'reason').slice(0, 300);
  if (!reason) return 'Alasan wajib diisi.';
  db.prepare(`UPDATE PurchaseOrder SET status='CANCELLED', cancelReason=?, updatedAt=? WHERE poNumber=? AND status NOT IN ('EXPIRED','CANCELLED')`).run(reason, nowIso(), poNumber);
  return null;
}

// ---------- Pengaturan ----------
export function saveSettings(fd: FormData): Err {
  const wa = normalizePhone(s(fd, 'OWNER_WA_NUMBER'));
  const lead = parseInt(s(fd, 'MIN_LEAD_DAYS'));
  const days = parseInt(s(fd, 'CONTRACT_DAYS'));
  const announcement = s(fd, 'ANNOUNCEMENT_TEXT').slice(0, 200);
  if (!wa) return 'Nomor WhatsApp owner tidak valid.';
  if (!(lead >= 0 && lead <= 30)) return 'Minimal hari pemesanan harus 0–30.';
  if (!(days >= 1 && days <= 90)) return 'Durasi kontrak harus 1–90 hari.';
  const set = db.prepare('INSERT INTO Setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  db.transaction(() => {
    set.run('OWNER_WA_NUMBER', wa);
    set.run('MIN_LEAD_DAYS', String(lead));
    set.run('CONTRACT_DAYS', String(days));
    set.run('ANNOUNCEMENT_TEXT', announcement);
  })();
  return null;
}
