import { notFound } from 'next/navigation';
import { db, type PaymentTransaction } from '@/lib/db';
import { GATEWAY } from '@/lib/gateway';
import { rupiah, METHOD_LABEL, type PayMethod } from '@/lib/format';
import EwalletButtons from './EwalletButtons';

export const metadata = { title: 'E-wallet (sandbox)', robots: { index: false } };

/** Stands in for the e-wallet app the gateway would redirect to. */
export default async function EwalletSandbox({ params }: { params: Promise<{ ref: string }> }) {
  if (GATEWAY !== 'sandbox') notFound();
  const { ref } = await params;
  const tx = db.prepare('SELECT * FROM PaymentTransaction WHERE gatewayRef = ?').get(ref) as PaymentTransaction | undefined;
  if (!tx) notFound();
  const po = db.prepare('SELECT poNumber FROM PurchaseOrder WHERE id = ?').get(tx.purchaseOrderId) as { poNumber: string };
  return (
    <main className="section">
      <div className="container">
        <div className="card card-pad center-card stack">
          <span className="overline">Sandbox · {METHOD_LABEL[tx.method as PayMethod]}</span>
          <h1 className="h2">Konfirmasi pembayaran</h1>
          <p className="muted">Merchant: Masakin · {po.poNumber}</p>
          <p className="price" style={{ fontSize: '2rem', margin: 0 }}>{rupiah(tx.amount)}</p>
          <EwalletButtons gatewayRef={ref} poNumber={po.poNumber} pending={tx.status === 'PENDING'} />
        </div>
      </div>
    </main>
  );
}
