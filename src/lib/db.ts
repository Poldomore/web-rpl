import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './password';

export const DATA_DIR = path.join(process.cwd(), 'data');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS Package (
  id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', contents TEXT NOT NULL DEFAULT '[]', imageUrl TEXT NOT NULL DEFAULT '',
  pricePerPortion INTEGER NOT NULL, contractPricePerPortion INTEGER,
  isActive INTEGER NOT NULL DEFAULT 0, isFeatured INTEGER NOT NULL DEFAULT 0, sortOrder INTEGER NOT NULL DEFAULT 0,
  archivedAt TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS PurchaseOrder (
  id TEXT PRIMARY KEY, poNumber TEXT UNIQUE NOT NULL, recipientName TEXT NOT NULL, phone TEXT NOT NULL,
  address TEXT NOT NULL, notes TEXT, scheme TEXT NOT NULL, deliveryDate TEXT, startDate TEXT, endDate TEXT,
  contractDays INTEGER, paymentOption TEXT NOT NULL, paymentMethod TEXT NOT NULL,
  grandTotal INTEGER NOT NULL, amountPaid INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL,
  markedPaidBy TEXT, markedPaidAt TEXT, cancelReason TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS PurchaseOrderItem (
  id TEXT PRIMARY KEY, purchaseOrderId TEXT NOT NULL REFERENCES PurchaseOrder(id), packageId TEXT NOT NULL REFERENCES Package(id),
  packageName TEXT NOT NULL, unitPrice INTEGER NOT NULL, qty INTEGER NOT NULL, lineTotal INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS PaymentTransaction (
  id TEXT PRIMARY KEY, purchaseOrderId TEXT NOT NULL REFERENCES PurchaseOrder(id), gateway TEXT NOT NULL,
  gatewayRef TEXT NOT NULL, method TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL,
  qrString TEXT, redirectUrl TEXT, expiresAt TEXT, paidAt TEXT, rawPayload TEXT, createdAt TEXT NOT NULL,
  UNIQUE (gateway, gatewayRef)
);
CREATE TABLE IF NOT EXISTS AdminUser (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, passwordHash TEXT NOT NULL, name TEXT NOT NULL, createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS Setting (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_po_status ON PurchaseOrder(status, createdAt);
`;

const SEED = [
  { slug: 'ayam-bakar-kecap', name: 'Ayam Bakar Kecap', category: 'Ayam', price: 29000, contract: 27000,
    description: 'Ayam bakar bumbu kecap manis yang meresap, dibakar perlahan sampai harum.',
    contents: ['Nasi putih', 'Ayam bakar kecap', 'Tumis buncis', 'Sambal bawang', 'Lalapan'] },
  { slug: 'rendang-sapi', name: 'Rendang Sapi', category: 'Sapi', price: 36000, contract: 33000,
    description: 'Rendang daging sapi empuk dengan bumbu rempah khas Minang yang dimasak berjam-jam.',
    contents: ['Nasi putih', 'Rendang sapi', 'Sayur nangka', 'Sambal hijau', 'Kerupuk'] },
  { slug: 'ayam-sambal-matah', name: 'Ayam Sambal Matah', category: 'Ayam', price: 31000, contract: 29000,
    description: 'Ayam goreng renyah disiram sambal matah segar khas Bali.',
    contents: ['Nasi putih', 'Ayam goreng', 'Sambal matah', 'Sayur urap', 'Telur rebus'] },
  { slug: 'ikan-bakar', name: 'Ikan Bakar', category: 'Ikan', price: 34000, contract: 31000,
    description: 'Ikan bakar bumbu kuning dengan sambal dabu-dabu dan lalapan segar.',
    contents: ['Nasi putih', 'Ikan bakar', 'Sambal dabu-dabu', 'Lalapan', 'Tahu goreng'] },
];

function seed(d: Database.Database) {
  const now = new Date().toISOString();
  if (!(d.prepare('SELECT COUNT(*) c FROM Package').get() as { c: number }).c) {
    const ins = d.prepare(`INSERT INTO Package (id,slug,name,category,description,contents,imageUrl,pricePerPortion,contractPricePerPortion,isActive,isFeatured,sortOrder,createdAt,updatedAt)
      VALUES (?,?,?,?,?,?,?,?,?,1,1,?,?,?)`);
    SEED.forEach((p, i) => ins.run(crypto.randomUUID(), p.slug, p.name, p.category, p.description, JSON.stringify(p.contents),
      `/img/${p.slug}.jpg`, p.price, p.contract, i, now, now));
  }
  if (!(d.prepare('SELECT COUNT(*) c FROM AdminUser').get() as { c: number }).c) {
    const email = process.env.ADMIN_EMAIL || 'admin@masakin.test';
    const password = process.env.ADMIN_PASSWORD || 'masakin123';
    d.prepare('INSERT INTO AdminUser VALUES (?,?,?,?,?)').run(crypto.randomUUID(), email.toLowerCase(), hashPassword(password), 'Owner', now);
  }
  const defaults: Record<string, string> = {
    OWNER_WA_NUMBER: process.env.OWNER_WA_NUMBER || '6281234567890',
    ANNOUNCEMENT_TEXT: 'Pesan paling lambat H-1 · Antar setiap hari pukul 10.00–12.00',
    MIN_LEAD_DAYS: '1',
    CONTRACT_DAYS: '30',
  };
  const ins = d.prepare('INSERT OR IGNORE INTO Setting VALUES (?,?)');
  for (const [k, v] of Object.entries(defaults)) ins.run(k, v);
}

function open() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const d = new Database(path.join(DATA_DIR, 'masakin.db'));
  d.pragma('busy_timeout = 5000');
  d.pragma('journal_mode = WAL');
  d.pragma('foreign_keys = ON');
  d.exec(SCHEMA);
  // Several build/dev workers may open the db at once: an IMMEDIATE transaction makes the seed check atomic.
  d.transaction(() => seed(d)).immediate();
  return d;
}

// Reuse one connection across dev hot reloads.
const g = globalThis as unknown as { __masakinDb?: Database.Database };
export const db = g.__masakinDb ?? (g.__masakinDb = open());

export const uid = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

// ---- Types (rows as stored) ----
export type Package = {
  id: string; slug: string; name: string; category: string; description: string; contents: string; imageUrl: string;
  pricePerPortion: number; contractPricePerPortion: number | null; isActive: number; isFeatured: number; sortOrder: number;
  archivedAt: string | null; createdAt: string; updatedAt: string;
};
export type PoStatus = 'PENDING_PAYMENT' | 'DP_PAID' | 'PAID_FULL' | 'EXPIRED' | 'CANCELLED';
export type PurchaseOrder = {
  id: string; poNumber: string; recipientName: string; phone: string; address: string; notes: string | null;
  scheme: 'ONE_TIME' | 'CONTRACT'; deliveryDate: string | null; startDate: string | null; endDate: string | null;
  contractDays: number | null; paymentOption: 'DP_50' | 'FULL'; paymentMethod: string; grandTotal: number; amountPaid: number;
  status: PoStatus; markedPaidBy: string | null; markedPaidAt: string | null; cancelReason: string | null; createdAt: string; updatedAt: string;
};
export type PurchaseOrderItem = { id: string; purchaseOrderId: string; packageId: string; packageName: string; unitPrice: number; qty: number; lineTotal: number };
export type PaymentTransaction = {
  id: string; purchaseOrderId: string; gateway: string; gatewayRef: string; method: string; amount: number;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED'; qrString: string | null; redirectUrl: string | null; expiresAt: string | null;
  paidAt: string | null; rawPayload: string | null; createdAt: string;
};

export function getSetting(key: 'OWNER_WA_NUMBER' | 'ANNOUNCEMENT_TEXT' | 'MIN_LEAD_DAYS' | 'CONTRACT_DAYS') {
  return (db.prepare('SELECT value FROM Setting WHERE key = ?').get(key) as { value: string } | undefined)?.value ?? '';
}
export const minLeadDays = () => Math.max(0, parseInt(getSetting('MIN_LEAD_DAYS')) || 1);
export const contractDays = () => Math.max(1, parseInt(getSetting('CONTRACT_DAYS')) || 30);
export const ownerWa = () => getSetting('OWNER_WA_NUMBER') || process.env.OWNER_WA_NUMBER || '';

export function activePackages(category?: string) {
  const rows = db.prepare(`SELECT * FROM Package WHERE isActive = 1 AND archivedAt IS NULL ${category ? 'AND category = ?' : ''}
    ORDER BY sortOrder, name`).all(...(category ? [category] : [])) as Package[];
  return rows;
}
export function activePackageBySlug(slug: string) {
  return db.prepare('SELECT * FROM Package WHERE slug = ? AND isActive = 1 AND archivedAt IS NULL').get(slug) as Package | undefined;
}

/** POs left unpaid for more than 24 hours become EXPIRED (PRD §6.2). */
export function expireStalePOs() {
  // shortcut: expired lazily on read instead of a cron job; fine for one server, add a scheduler if reports need exact timing.
  const cutoff = new Date(Date.now() - 24 * 3600_000).toISOString();
  db.prepare(`UPDATE PurchaseOrder SET status = 'EXPIRED', updatedAt = ? WHERE status = 'PENDING_PAYMENT' AND createdAt < ?`).run(nowIso(), cutoff);
}

export function getPO(poNumber: string) {
  expireStalePOs();
  const po = db.prepare('SELECT * FROM PurchaseOrder WHERE poNumber = ?').get(poNumber) as PurchaseOrder | undefined;
  if (!po) return null;
  const items = db.prepare('SELECT * FROM PurchaseOrderItem WHERE purchaseOrderId = ?').all(po.id) as PurchaseOrderItem[];
  const txs = db.prepare('SELECT * FROM PaymentTransaction WHERE purchaseOrderId = ? ORDER BY createdAt DESC').all(po.id) as PaymentTransaction[];
  return { po, items, txs };
}
