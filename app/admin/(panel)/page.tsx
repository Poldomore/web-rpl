import Link from 'next/link';
import { db, expireStalePOs, type PurchaseOrder } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { rupiah, todayWIB, formatDateTime, SCHEME_LABEL } from '@/lib/format';
import { Icon, type IconName } from '@/components/icons';
import { PageHead, StatusBadge } from './ui';

const n = (sql: string, ...args: unknown[]) => (db.prepare(sql).get(...args) as { v: number | null }).v ?? 0;

export default async function Dashboard() {
  await requireAdmin();
  expireStalePOs();
  const since = new Date(Date.now() - 7 * 24 * 3600_000).toISOString();
  const metrics: [IconName, string, string | number, string, boolean?][] = [
    ['bag', 'PO masuk', n(`SELECT COUNT(*) v FROM PurchaseOrder WHERE createdAt >= ? AND status IN ('DP_PAID','PAID_FULL')`, since), '7 hari terakhir'],
    ['banknote', 'Pendapatan diterima', rupiah(n(`SELECT SUM(amount) v FROM PaymentTransaction WHERE status = 'PAID' AND paidAt >= ?`, since)), '7 hari terakhir'],
    ['calendar', 'Kontrak aktif', n(`SELECT COUNT(*) v FROM PurchaseOrder WHERE scheme = 'CONTRACT' AND status IN ('DP_PAID','PAID_FULL') AND endDate >= ?`, todayWIB()), 'Sedang diantar harian'],
    ['wallet', 'DP belum lunas', n(`SELECT COUNT(*) v FROM PurchaseOrder WHERE status = 'DP_PAID'`), 'Perlu ditagih via WhatsApp', true],
  ];
  const latest = db.prepare('SELECT * FROM PurchaseOrder ORDER BY createdAt DESC LIMIT 5').all() as PurchaseOrder[];

  return (
    <>
      <PageHead overline="Ringkasan" title="Dashboard dapur" sub="Pantau purchase order, pembayaran, dan kontrak yang berjalan."
        action={<Link href="/admin/po" className="btn btn-secondary">Lihat semua PO <Icon name="arrowRight" /></Link>} />
      <div className="metrics">
        {metrics.map(([icon, label, value, sub, hi]) => (
          <div key={label} className={'card metric' + (hi ? ' metric-hi' : '')}>
            <span className="metric-icon"><Icon name={icon} size={16} /></span>
            <span className="muted small">{label}</span>
            <span className="metric-value">{value}</span>
            <span className="muted small">{sub}</span>
          </div>
        ))}
      </div>
      <div className="card card-pad">
        <div className="between" style={{ marginBottom: 16 }}>
          <h2 className="title">PO terbaru</h2>
          <span className="badge badge-soft">5 terakhir</span>
        </div>
        {latest.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>No. PO</th><th>Waktu</th><th>Nama</th><th>Skema</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {latest.map((po) => (
                  <tr key={po.id}>
                    <td><Link href={`/admin/po/${po.poNumber}`}>{po.poNumber}</Link></td>
                    <td>{formatDateTime(po.createdAt)}</td>
                    <td>{po.recipientName}</td>
                    <td>{SCHEME_LABEL[po.scheme]}</td>
                    <td className="price">{rupiah(po.grandTotal)}</td>
                    <td><StatusBadge status={po.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted">Belum ada PO.</p>}
      </div>
    </>
  );
}
