import { NextResponse } from 'next/server';
import { getPO } from '@/lib/db';
import { createTransaction, expireTxIfDue } from '@/lib/gateway';
import { rateLimited, clientIp } from '@/lib/ratelimit';

/** "Coba lagi": new transaction for the same PO (PRD B-5). */
export async function POST(req: Request, { params }: { params: Promise<{ poNumber: string }> }) {
  if (rateLimited('retry:' + clientIp(req.headers), 10, 60_000)) return NextResponse.json({ error: 'Terlalu banyak percobaan.' }, { status: 429 });
  const data = getPO((await params).poNumber);
  if (!data) return NextResponse.json({ error: 'PO tidak ditemukan.' }, { status: 404 });
  const { po, txs } = data;
  if (po.status !== 'PENDING_PAYMENT') return NextResponse.json({ error: 'PO ini tidak bisa dibayar lagi.' }, { status: 409 });
  if (txs[0] && expireTxIfDue(txs[0]).status === 'PENDING') return NextResponse.json({ ok: true }); // still payable
  createTransaction(po, po.paymentOption === 'DP_50' ? Math.ceil(po.grandTotal * 0.5) : po.grandTotal);
  return NextResponse.json({ ok: true });
}
