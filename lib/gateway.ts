import crypto from 'node:crypto';
import { db, uid, nowIso, type PaymentTransaction, type PurchaseOrder } from './db';

/*
 * Payment gateway adapter. PRD §8.1: Midtrans or Xendit is not decided yet, so v1 ships a
 * "sandbox" gateway that follows the same contract: create transaction → QR / redirect →
 * signed webhook → server verifies signature + amount. To go live, implement createTransaction()
 * and the webhook payload mapping for the chosen provider; nothing else needs to change.
 */
export const GATEWAY = process.env.PAYMENT_GATEWAY || 'sandbox';
const QR_TTL_MIN = 15;

function webhookSecret() {
  const s = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!s && process.env.NODE_ENV === 'production') throw new Error('PAYMENT_WEBHOOK_SECRET is not set');
  return s || 'dev-webhook-secret';
}

export const sign = (rawBody: string) => crypto.createHmac('sha256', webhookSecret()).update(rawBody).digest('hex');

export function createTransaction(po: PurchaseOrder, amount: number): PaymentTransaction {
  const ref = 'SBX-' + crypto.randomBytes(6).toString('hex').toUpperCase();
  const isQris = po.paymentMethod === 'QRIS';
  const tx: PaymentTransaction = {
    id: uid(), purchaseOrderId: po.id, gateway: GATEWAY, gatewayRef: ref, method: po.paymentMethod, amount, status: 'PENDING',
    qrString: isQris ? `00020101021226MASAKIN.SANDBOX|${ref}|${amount}` : null,
    redirectUrl: isQris ? null : `/sandbox/ewallet/${ref}`,
    expiresAt: new Date(Date.now() + QR_TTL_MIN * 60_000).toISOString(),
    paidAt: null, rawPayload: null, createdAt: nowIso(),
  };
  db.prepare(`INSERT INTO PaymentTransaction VALUES (@id,@purchaseOrderId,@gateway,@gatewayRef,@method,@amount,@status,@qrString,@redirectUrl,@expiresAt,@paidAt,@rawPayload,@createdAt)`).run(tx);
  return tx;
}

/** A pending transaction past its expiry is marked EXPIRED. */
export function expireTxIfDue(tx: PaymentTransaction) {
  // shortcut: real gateways send an "expire" webhook; the sandbox has none, so we expire on read.
  if (tx.status === 'PENDING' && tx.expiresAt && tx.expiresAt < nowIso()) {
    db.prepare(`UPDATE PaymentTransaction SET status = 'EXPIRED' WHERE id = ? AND status = 'PENDING'`).run(tx.id);
    tx.status = 'EXPIRED';
  }
  return tx;
}

type WebhookPayload = { gatewayRef: string; status: 'PAID' | 'EXPIRED' | 'FAILED'; amount: number; paidAt?: string };

/** Single source of truth for payment status (PRD B-6). Idempotent. */
export function handleWebhook(rawBody: string, signature: string | null): { code: number; message: string } {
  const expected = Buffer.from(sign(rawBody));
  const given = Buffer.from(signature || '');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return { code: 401, message: 'invalid signature' };

  let p: WebhookPayload;
  try { p = JSON.parse(rawBody); } catch { return { code: 400, message: 'invalid json' }; }
  if (!p || typeof p.gatewayRef !== 'string' || !['PAID', 'EXPIRED', 'FAILED'].includes(p.status)) return { code: 400, message: 'invalid payload' };

  return db.transaction(() => {
    const tx = db.prepare('SELECT * FROM PaymentTransaction WHERE gateway = ? AND gatewayRef = ?').get(GATEWAY, p.gatewayRef) as PaymentTransaction | undefined;
    if (!tx) return { code: 404, message: 'unknown transaction' };
    if (tx.status !== 'PENDING') return { code: 200, message: 'already processed' };

    if (p.status === 'PAID') {
      if (p.amount !== tx.amount) return { code: 400, message: 'amount mismatch' };
      const paidAt = p.paidAt || nowIso();
      db.prepare(`UPDATE PaymentTransaction SET status = 'PAID', paidAt = ?, rawPayload = ? WHERE id = ?`).run(paidAt, rawBody, tx.id);
      const po = db.prepare('SELECT * FROM PurchaseOrder WHERE id = ?').get(tx.purchaseOrderId) as PurchaseOrder;
      // Money arrived: an EXPIRED PO (24h rule) is still honoured; a CANCELLED one is left for the admin to refund.
      if (po.status === 'PENDING_PAYMENT' || po.status === 'EXPIRED') {
        db.prepare('UPDATE PurchaseOrder SET status = ?, amountPaid = ?, updatedAt = ? WHERE id = ?')
          .run(po.paymentOption === 'DP_50' ? 'DP_PAID' : 'PAID_FULL', tx.amount, nowIso(), po.id);
      }
    } else {
      db.prepare('UPDATE PaymentTransaction SET status = ?, rawPayload = ? WHERE id = ?').run(p.status, rawBody, tx.id);
    }
    return { code: 200, message: 'ok' };
  })();
}
