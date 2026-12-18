import Link from 'next/link';
import { Icon } from '@/components/icons';
import { notFound } from 'next/navigation';
import { db, getPO } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { rupiah, formatDateTime, SCHEME_LABEL, PAYMENT_LABEL, METHOD_LABEL, type PayMethod } from '@/lib/format';
import { scheduleText, waLink } from '@/lib/wa';
import { markPaid, cancelPO } from '../../../actions';
import { StatusBadge } from '../../ui';

export default async function DetailPO({ params, searchParams }: { params: Promise<{ poNumber: string }>; searchParams: Promise<{ err?: string }> }) {
  await requireAdmin();
  const data = getPO((await params).poNumber);
  if (!data) notFound();
  const { err } = await searchParams;
  const { po, items, txs } = data;
  const markedBy = po.markedPaidBy ? (db.prepare('SELECT name, email FROM AdminUser WHERE id = ?').get(po.markedPaidBy) as { name: string; email: string } | undefined) : undefined;
  const isContract = po.scheme === 'CONTRACT';

  return (
    <div className="stack" style={{ gap: 24 }}>
      <Link href="/admin/po" className="back-link"><Icon name="arrowLeft" /> Daftar PO</Link>
      <div className="between">
        <div>
          <h1 className="admin-title">{po.poNumber}</h1>
          <p className="muted small" style={{ margin: '4px 0 0' }}>Dibuat {formatDateTime(po.createdAt)}</p>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <StatusBadge status={po.status} />
          <a className="btn btn-secondary btn-sm" href={waLink(po.phone)} target="_blank" rel="noreferrer">Chat pelanggan</a>
        </div>
      </div>

      <div className="layout-2">
        <div className="stack" style={{ gap: 24 }}>
          <section className="card card-pad">
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Pelanggan</h2>
            <dl className="kv" style={{ margin: 0 }}>
              <dt>Nama</dt><dd>{po.recipientName}</dd>
              <dt>No. HP</dt><dd>{po.phone}</dd>
              <dt>Alamat</dt><dd style={{ whiteSpace: 'pre-line' }}>{po.address}</dd>
              <dt>Catatan</dt><dd>{po.notes || '-'}</dd>
            </dl>
          </section>
          <section className="card card-pad table-wrap">
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Item</h2>
            <table className="table">
              <thead><tr><th>Paket</th><th>Harga</th><th>Porsi</th><th>Subtotal{isContract ? ' /hari' : ''}</th></tr></thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}><td>{i.packageName}</td><td>{rupiah(i.unitPrice)}</td><td>{i.qty}</td><td className="price">{rupiah(i.lineTotal)}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="card card-pad table-wrap">
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Riwayat transaksi</h2>
            <table className="table">
              <thead><tr><th>Waktu</th><th>Ref</th><th>Metode</th><th>Nominal</th><th>Status</th></tr></thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.id}>
                    <td>{formatDateTime(t.paidAt || t.createdAt)}</td>
                    <td className="small">{t.gatewayRef}</td>
                    <td>{t.method === 'MANUAL' ? 'Pelunasan manual' : METHOD_LABEL[t.method as PayMethod] ?? t.method}</td>
                    <td className="price">{rupiah(t.amount)}</td>
                    <td>{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <aside className="stack" style={{ gap: 24 }}>
          <section className="card card-pad">
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Skema & pembayaran</h2>
            <dl className="kv" style={{ margin: 0 }}>
              <dt>Skema</dt><dd>{SCHEME_LABEL[po.scheme]}{isContract ? ` (${po.contractDays} hari)` : ''}</dd>
              <dt>{isContract ? 'Periode' : 'Kirim'}</dt><dd>{scheduleText(po)}</dd>
              <dt>Opsi</dt><dd>{PAYMENT_LABEL[po.paymentOption]}</dd>
              <dt>Total</dt><dd>{rupiah(po.grandTotal)}</dd>
              <dt>Dibayar</dt><dd>{rupiah(po.amountPaid)}</dd>
              <dt>Sisa</dt><dd>{rupiah(po.grandTotal - po.amountPaid)}</dd>
              {po.markedPaidAt && <><dt>Ditandai lunas</dt><dd>{markedBy?.name ?? '-'}, {formatDateTime(po.markedPaidAt)}</dd></>}
              {po.cancelReason && <><dt>Alasan batal</dt><dd>{po.cancelReason}</dd></>}
            </dl>
          </section>

          {po.status === 'DP_PAID' && (
            <form action={markPaid} className="card card-pad stack">
              <h2 style={{ fontSize: '1.05rem' }}>Tandai lunas</h2>
              <input type="hidden" name="poNumber" value={po.poNumber} />
              <label className="row small" style={{ alignItems: 'flex-start' }}>
                <input type="checkbox" name="confirm" required style={{ marginTop: 4, accentColor: 'var(--green)' }} />
                <span>Saya sudah menerima pelunasan {rupiah(po.grandTotal - po.amountPaid)} dari pelanggan.</span>
              </label>
              {err === 'confirm' && <span className="error-text">Centang konfirmasi dulu.</span>}
              <button className="btn btn-primary btn-block">Tandai lunas</button>
            </form>
          )}

          {po.status !== 'EXPIRED' && po.status !== 'CANCELLED' && (
            <form action={cancelPO} className="card card-pad stack">
              <h2 style={{ fontSize: '1.05rem' }}>Batalkan PO</h2>
              <input type="hidden" name="poNumber" value={po.poNumber} />
              <div className="field">
                <label htmlFor="reason">Alasan</label>
                <textarea className="input" id="reason" name="reason" required maxLength={300} />
              </div>
              {err === 'reason' && <span className="error-text">Alasan wajib diisi.</span>}
              <p className="hint" style={{ margin: 0 }}>Refund (jika ada) diurus manual.</p>
              <button className="btn btn-danger btn-block">Batalkan PO</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
