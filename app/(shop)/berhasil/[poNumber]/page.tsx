import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getPO, ownerWa } from '@/lib/db';
import { rupiah, SCHEME_LABEL, PAYMENT_LABEL } from '@/lib/format';
import { ownerMessage, scheduleText, waLink } from '@/lib/wa';
import WaRedirect from './WaRedirect';
import { Icon } from '@/components/icons';

export const metadata: Metadata = { title: 'Pembayaran berhasil', robots: { index: false } };

export default async function BerhasilPage({ params }: { params: Promise<{ poNumber: string }> }) {
  const data = getPO((await params).poNumber);
  if (!data) notFound();
  const { po, items } = data;
  if (po.status !== 'DP_PAID' && po.status !== 'PAID_FULL') redirect(`/bayar/${po.poNumber}`);

  const url = waLink(ownerWa(), ownerMessage(po, items));
  const remaining = po.grandTotal - po.amountPaid;
  return (
    <section className="section">
      <div className="container">
        <div className="card card-pad center-card stack" style={{ gap: 20 }}>
          <div className="success-icon"><Icon name="check" size={34} /></div>
          <div>
            <h1 className="h2">Pembayaran berhasil</h1>
            <p className="muted" style={{ margin: '8px 0 0' }}>Purchase Order <strong style={{ color: 'var(--text)' }}>{po.poNumber}</strong></p>
          </div>
          <dl className="kv card-pad" style={{ background: 'var(--cream)', borderRadius: 14, margin: 0 }}>
            <dt>Paket</dt><dd>{items.map((i) => <div key={i.id}>{i.packageName} × {i.qty} porsi</div>)}</dd>
            <dt>Skema</dt><dd>{SCHEME_LABEL[po.scheme]}</dd>
            <dt>{po.scheme === 'CONTRACT' ? 'Periode' : 'Tanggal kirim'}</dt><dd>{scheduleText(po)}</dd>
            <dt>Total</dt><dd>{rupiah(po.grandTotal)}</dd>
            <dt>Dibayar</dt><dd style={{ color: 'var(--green)' }}>{rupiah(po.amountPaid)} ({PAYMENT_LABEL[po.paymentOption]})</dd>
            <dt>Sisa</dt><dd>{rupiah(remaining)}</dd>
          </dl>
          <p style={{ margin: 0 }}>Pesananmu akan dikonfirmasi oleh owner via WhatsApp.</p>
          <WaRedirect url={url} />
        </div>
      </div>
    </section>
  );
}
