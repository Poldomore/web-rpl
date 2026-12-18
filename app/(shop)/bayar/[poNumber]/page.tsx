import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import QRCode from 'qrcode';
import { getPO } from '@/lib/db';
import { expireTxIfDue, GATEWAY } from '@/lib/gateway';
import { CheckoutSteps } from '@/components/shop';
import PayPanel from './PayPanel';

export const metadata: Metadata = { title: 'Pembayaran', robots: { index: false } };

export default async function BayarPage({ params }: { params: Promise<{ poNumber: string }> }) {
  const { poNumber } = await params;
  const data = getPO(poNumber);
  if (!data) notFound();
  const { po, txs } = data;
  if (po.status === 'DP_PAID' || po.status === 'PAID_FULL') redirect(`/berhasil/${po.poNumber}`);

  const tx = txs[0] ? expireTxIfDue(txs[0]) : null;
  const qr = tx?.status === 'PENDING' && tx.qrString ? await QRCode.toDataURL(tx.qrString, { margin: 1, width: 480, color: { dark: '#173d2b' } }) : null;

  return (
    <section className="section">
      <div className="container stack" style={{ gap: 24 }}>
        <CheckoutSteps current={2} />
        <PayPanel
          poNumber={po.poNumber}
          poStatus={po.status}
          tx={tx && { status: tx.status, method: tx.method, amount: tx.amount, expiresAt: tx.expiresAt, redirectUrl: tx.redirectUrl, gatewayRef: tx.gatewayRef }}
          qr={qr}
          sandbox={GATEWAY === 'sandbox'}
        />
      </div>
    </section>
  );
}
