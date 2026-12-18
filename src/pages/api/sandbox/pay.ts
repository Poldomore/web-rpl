import type { APIRoute } from 'astro';
import { db, type PaymentTransaction } from '@/lib/db';
import { GATEWAY, handleWebhook, sign } from '@/lib/gateway';

/** Sandbox only: pretends to be the gateway and sends itself a signed webhook. */
export const POST: APIRoute = async ({ request: req }) => {
  if (GATEWAY !== 'sandbox') return Response.json({ error: 'not available' }, { status: 404 });
  const { gatewayRef, outcome } = await req.json().catch(() => ({}));
  const tx = db.prepare('SELECT * FROM PaymentTransaction WHERE gateway = ? AND gatewayRef = ?').get(GATEWAY, gatewayRef) as PaymentTransaction | undefined;
  if (!tx) return Response.json({ error: 'not found' }, { status: 404 });
  const body = JSON.stringify({ gatewayRef, status: outcome === 'FAILED' ? 'FAILED' : 'PAID', amount: tx.amount, paidAt: new Date().toISOString() });
  const { code, message } = handleWebhook(body, sign(body));
  return Response.json({ message }, { status: code });
};
