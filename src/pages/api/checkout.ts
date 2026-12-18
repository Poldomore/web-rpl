import type { APIRoute } from 'astro';
import { db, uid, nowIso, minLeadDays, contractDays, type Package, type PurchaseOrder } from '@/lib/db';
import { computeTotals, unitPrice, type Scheme, type PaymentOption } from '@/lib/pricing';
import { normalizePhone, todayWIB, addDays, METHOD_LABEL } from '@/lib/format';
import { createTransaction } from '@/lib/gateway';
import { rateLimited, clientIp } from '@/lib/ratelimit';

const bad = (error: string, status = 400) => Response.json({ error }, { status });
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const isYmd = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));

export const POST: APIRoute = async ({ request: req }) => {
  if (rateLimited('checkout:' + clientIp(req.headers), 10, 60_000)) return bad('Terlalu banyak percobaan. Coba lagi sebentar lagi.', 429);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad('Data tidak valid.'); }

  const recipientName = str(b.recipientName);
  const phone = normalizePhone(str(b.phone));
  const address = str(b.address);
  const notes = str(b.notes);
  const scheme = b.scheme as Scheme;
  const paymentOption = b.paymentOption as PaymentOption;
  const paymentMethod = str(b.paymentMethod);
  const date = str(b.date);

  if (recipientName.length < 2 || recipientName.length > 100) return bad('Nama penerima harus 2–100 karakter.');
  if (!phone) return bad('Nomor telepon tidak valid. Gunakan format 08…, +628…, atau 628….');
  if (address.length < 10 || address.length > 500) return bad('Alamat harus 10–500 karakter.');
  if (notes.length > 300) return bad('Catatan maksimal 300 karakter.');
  if (scheme !== 'ONE_TIME' && scheme !== 'CONTRACT') return bad('Pilih skema pembelian.');
  if (paymentOption !== 'DP_50' && paymentOption !== 'FULL') return bad('Pilih nominal pembayaran.');
  if (!(paymentMethod in METHOD_LABEL)) return bad('Pilih metode pembayaran.');
  if (!isYmd(date)) return bad('Pilih tanggal.');
  const earliest = addDays(todayWIB(), minLeadDays());
  if (date < earliest) return bad('Tanggal paling cepat adalah ' + earliest + '.');

  // Only ids and quantities are taken from the client; prices come from the database (PRD C-14).
  const rawItems = Array.isArray(b.items) ? b.items : [];
  const qtyById = new Map<string, number>();
  for (const it of rawItems) {
    const id = str(it?.packageId);
    const qty = Number(it?.qty);
    if (!id || !Number.isInteger(qty) || qty < 1 || qty > 50) return bad('Jumlah porsi harus 1–50.');
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }
  if (!qtyById.size) return bad('Keranjang kosong.');
  const pkgs = db.prepare(`SELECT * FROM Package WHERE isActive = 1 AND archivedAt IS NULL AND id IN (${[...qtyById.keys()].map(() => '?').join(',')})`)
    .all(...qtyById.keys()) as Package[];
  if (pkgs.length !== qtyById.size) return bad('Ada paket yang sudah tidak tersedia. Periksa kembali keranjangmu.');

  const days = contractDays();
  const lines = pkgs.map((p) => ({ ...p, qty: qtyById.get(p.id)! }));
  const totals = computeTotals(lines, scheme, paymentOption, days);
  if (totals.grandTotal <= 0) return bad('Total tidak valid.');

  const poNumber = db.transaction(() => {
    const now = nowIso();
    const ymd = todayWIB().replaceAll('-', '').slice(2);
    const prefix = `MSK-${ymd}-`;
    const last = db.prepare('SELECT poNumber FROM PurchaseOrder WHERE poNumber LIKE ? ORDER BY poNumber DESC LIMIT 1').get(prefix + '%') as { poNumber: string } | undefined;
    const seq = (last ? parseInt(last.poNumber.slice(-4)) : 0) + 1;
    const po: PurchaseOrder = {
      id: uid(), poNumber: prefix + String(seq).padStart(4, '0'), recipientName, phone, address, notes: notes || null, scheme,
      deliveryDate: scheme === 'ONE_TIME' ? date : null,
      startDate: scheme === 'CONTRACT' ? date : null,
      endDate: scheme === 'CONTRACT' ? addDays(date, days - 1) : null,
      contractDays: scheme === 'CONTRACT' ? days : null,
      paymentOption, paymentMethod, grandTotal: totals.grandTotal, amountPaid: 0, status: 'PENDING_PAYMENT',
      markedPaidBy: null, markedPaidAt: null, cancelReason: null, createdAt: now, updatedAt: now,
    };
    db.prepare(`INSERT INTO PurchaseOrder VALUES (@id,@poNumber,@recipientName,@phone,@address,@notes,@scheme,@deliveryDate,@startDate,@endDate,@contractDays,
      @paymentOption,@paymentMethod,@grandTotal,@amountPaid,@status,@markedPaidBy,@markedPaidAt,@cancelReason,@createdAt,@updatedAt)`).run(po);
    const insItem = db.prepare('INSERT INTO PurchaseOrderItem VALUES (?,?,?,?,?,?,?)');
    for (const l of lines) {
      const price = unitPrice(l, scheme);
      insItem.run(uid(), po.id, l.id, l.name, price, l.qty, price * l.qty);
    }
    createTransaction(po, totals.amountDue);
    return po.poNumber;
  })();

  return Response.json({ poNumber });
};
