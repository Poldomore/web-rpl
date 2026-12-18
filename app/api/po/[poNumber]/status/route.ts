import { NextResponse } from 'next/server';
import { getPO } from '@/lib/db';
import { expireTxIfDue } from '@/lib/gateway';

// Public: returns payment state only, never customer data.
export async function GET(_: Request, { params }: { params: Promise<{ poNumber: string }> }) {
  const data = getPO((await params).poNumber);
  if (!data) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const tx = data.txs[0] ? expireTxIfDue(data.txs[0]) : null;
  return NextResponse.json({ status: data.po.status, txStatus: tx?.status ?? null, expiresAt: tx?.expiresAt ?? null });
}
