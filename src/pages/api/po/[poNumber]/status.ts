import type { APIRoute } from 'astro';
import { getPO } from '@/lib/db';
import { expireTxIfDue } from '@/lib/gateway';

// Public: returns payment state only, never customer data.
export const GET: APIRoute = async ({ params }) => {
  const data = getPO(params.poNumber!);
  if (!data) return Response.json({ error: 'not found' }, { status: 404 });
  const tx = data.txs[0] ? expireTxIfDue(data.txs[0]) : null;
  return Response.json({ status: data.po.status, txStatus: tx?.status ?? null, expiresAt: tx?.expiresAt ?? null });
};
