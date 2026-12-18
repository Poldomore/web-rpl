// Smoke test of PRD §12 acceptance criteria against a running server: `npm start`, then `node scripts/e2e.mjs`.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import Database from 'better-sqlite3';

const B = process.env.BASE_URL || 'http://localhost:3000';
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n').filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const db = new Database('data/masakin.db');
const pkg = (slug) => db.prepare('SELECT * FROM Package WHERE slug = ?').get(slug);
const lastTx = (po) => db.prepare('SELECT t.* FROM PaymentTransaction t JOIN PurchaseOrder p ON p.id = t.purchaseOrderId WHERE p.poNumber = ? ORDER BY t.createdAt DESC').get(po);
const poRow = (po) => db.prepare('SELECT * FROM PurchaseOrder WHERE poNumber = ?').get(po);
const tomorrow = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
const json = (path, body, headers = {}) => fetch(B + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body), redirect: 'manual' });
const order = (extra) => ({ recipientName: 'Budi Santoso', phone: '0812-3456-7890', address: 'Jl. Melati No. 12, Bandung', notes: '', date: tomorrow, ...extra });
const signed = (body) => json('/api/webhooks/payment', body, { 'x-signature': crypto.createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET).update(body).digest('hex') });

const rendang = pkg('rendang-sapi');
const ayam = pkg('ayam-bakar-kecap');

// 1 + 4: one-time, DP 50%, QRIS, 2 portions; forged prices in the request are ignored
let r = await json('/api/checkout', order({ scheme: 'ONE_TIME', paymentOption: 'DP_50', paymentMethod: 'QRIS', grandTotal: 1, items: [{ packageId: rendang.id, qty: 2, pricePerPortion: 1 }] }));
const po1 = (await r.json()).poNumber;
assert.match(po1, /^MSK-\d{6}-\d{4}$/);
assert.equal(poRow(po1).grandTotal, rendang.pricePerPortion * 2);
assert.equal(lastTx(po1).amount, Math.ceil(rendang.pricePerPortion * 2 * 0.5));
assert.equal(poRow(po1).phone, '6281234567890');

// 5: success page before payment redirects to the pay page
r = await fetch(`${B}/berhasil/${po1}`, { redirect: 'manual' });
assert.ok([302, 303, 307, 308].includes(r.status) && r.headers.get('location').includes(`/bayar/${po1}`), 'berhasil redirects when unpaid');

// webhook security: bad signature, wrong amount
const ref1 = lastTx(po1).gatewayRef;
assert.equal((await json('/api/webhooks/payment', JSON.stringify({ gatewayRef: ref1, status: 'PAID', amount: lastTx(po1).amount }), { 'x-signature': 'x' })).status, 401);
assert.equal((await signed(JSON.stringify({ gatewayRef: ref1, status: 'PAID', amount: 1 }))).status, 400);
assert.equal(poRow(po1).status, 'PENDING_PAYMENT');

// pay (twice = idempotent)
const paid = JSON.stringify({ gatewayRef: ref1, status: 'PAID', amount: lastTx(po1).amount });
assert.equal((await signed(paid)).status, 200);
assert.equal((await (await signed(paid)).json()).message, 'already processed');
assert.equal(poRow(po1).status, 'DP_PAID');
assert.equal(poRow(po1).amountPaid, Math.ceil(rendang.pricePerPortion));
const page = await (await fetch(`${B}/berhasil/${po1}`)).text();
const wa = decodeURIComponent(page.match(/https:\/\/wa\.me\/\d+\?text=([^"]+)/)[1].replaceAll('&amp;', '&'));
assert.ok(wa.includes(`No. PO      : ${po1}`) && wa.includes('Rendang Sapi × 2 porsi') && wa.includes('(DP 50%)'), 'WA message filled');

// 2: contract + full via e-wallet → daily × 30, PAID_FULL
r = await json('/api/checkout', order({ scheme: 'CONTRACT', paymentOption: 'FULL', paymentMethod: 'GOPAY', items: [{ packageId: ayam.id, qty: 1 }, { packageId: rendang.id, qty: 2 }] }));
const po2 = (await r.json()).poNumber;
const daily = ayam.contractPricePerPortion + rendang.contractPricePerPortion * 2;
assert.equal(poRow(po2).grandTotal, daily * 30);
assert.ok(lastTx(po2).redirectUrl.startsWith('/sandbox/ewallet/'));
await json('/api/sandbox/pay', { gatewayRef: lastTx(po2).gatewayRef, outcome: 'PAID' });
assert.equal(poRow(po2).status, 'PAID_FULL');

// 3: QR left to expire → tx EXPIRED, PO stays PENDING_PAYMENT, retry makes a new transaction
r = await json('/api/checkout', order({ scheme: 'ONE_TIME', paymentOption: 'FULL', paymentMethod: 'QRIS', items: [{ packageId: ayam.id, qty: 1 }] }));
const po3 = (await r.json()).poNumber;
db.prepare('UPDATE PaymentTransaction SET expiresAt = ? WHERE gatewayRef = ?').run(new Date(Date.now() - 1000).toISOString(), lastTx(po3).gatewayRef);
const st = await (await fetch(`${B}/api/po/${po3}/status`)).json();
assert.deepEqual([st.status, st.txStatus], ['PENDING_PAYMENT', 'EXPIRED']);
assert.ok((await (await fetch(`${B}/bayar/${po3}`)).text()).includes('Waktu pembayaran habis'));
assert.equal((await json(`/api/po/${po3}/retry`, {})).status, 200);
assert.equal(lastTx(po3).status, 'PENDING');

// validation: bad phone, past date
assert.equal((await json('/api/checkout', order({ phone: '123', scheme: 'ONE_TIME', paymentOption: 'FULL', paymentMethod: 'QRIS', items: [{ packageId: ayam.id, qty: 1 }] }))).status, 400);
assert.equal((await json('/api/checkout', order({ date: '2020-01-01', scheme: 'ONE_TIME', paymentOption: 'FULL', paymentMethod: 'QRIS', items: [{ packageId: ayam.id, qty: 1 }] }))).status, 400);

// 6 (partial): admin pages are protected
r = await fetch(`${B}/admin/po`, { redirect: 'manual' });
assert.ok(r.status >= 300 && r.status < 400 && r.headers.get('location').includes('/admin/login'), 'admin requires login');

// 7: draft package is hidden and 404s
db.prepare('UPDATE Package SET isActive = 0 WHERE id = ?').run(ayam.id);
assert.equal((await fetch(`${B}/paket/${ayam.slug}`)).status, 404);
assert.ok(!(await (await fetch(`${B}/paket`)).text()).includes(ayam.name));
db.prepare('UPDATE Package SET isActive = 1 WHERE id = ?').run(ayam.id);

console.log('e2e ok:', po1, po2, po3);
