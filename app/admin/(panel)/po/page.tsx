import Link from 'next/link';
import { db, expireStalePOs, type PurchaseOrder } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { rupiah, formatDateTime, SCHEME_LABEL, STATUS_LABEL } from '@/lib/format';
import { PageHead, StatusBadge } from '../ui';

type SP = { q?: string; skema?: string; status?: string };

export default async function DaftarPO({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  expireStalePOs();
  const { q = '', skema = '', status = '' } = await searchParams;
  const where: string[] = [];
  const args: string[] = [];
  if (skema in SCHEME_LABEL) { where.push('scheme = ?'); args.push(skema); }
  if (status in STATUS_LABEL) { where.push('status = ?'); args.push(status); }
  if (q.trim()) { where.push('(poNumber LIKE ? OR recipientName LIKE ? OR phone LIKE ?)'); const like = `%${q.trim()}%`; args.push(like, like, like); }
  // shortcut: capped at 200 rows without pagination; add paging once volume grows.
  const rows = db.prepare(`SELECT * FROM PurchaseOrder ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY createdAt DESC LIMIT 200`).all(...args) as PurchaseOrder[];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <PageHead overline="Pesanan" title="Purchase Order" sub="Semua PO, dengan filter skema dan status bayar." />
      <form className="filters card card-pad" role="search">
        <div className="field">
          <label htmlFor="q">Cari</label>
          <input className="input" id="q" name="q" defaultValue={q} placeholder="No. PO, nama, atau HP" />
        </div>
        <div className="field">
          <label htmlFor="skema">Skema</label>
          <select className="input" id="skema" name="skema" defaultValue={skema}>
            <option value="">Semua skema</option>
            {Object.entries(SCHEME_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="status">Status bayar</label>
          <select className="input" id="status" name="status" defaultValue={status}>
            <option value="">Semua status</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button className="btn btn-primary btn-sm" style={{ minHeight: 40 }}>Terapkan</button>
        {(q || skema || status) && <Link href="/admin/po" className="btn btn-quiet btn-sm">Reset</Link>}
      </form>
      <div className="card card-pad table-wrap">
        {rows.length ? (
          <table className="table">
            <thead><tr><th>No. PO</th><th>Tanggal</th><th>Nama</th><th>Skema</th><th>Total</th><th>Status bayar</th></tr></thead>
            <tbody>
              {rows.map((po) => (
                <tr key={po.id}>
                  <td><Link href={`/admin/po/${po.poNumber}`}>{po.poNumber}</Link></td>
                  <td>{formatDateTime(po.createdAt)}</td>
                  <td>{po.recipientName}<div className="muted small">{po.phone}</div></td>
                  <td>{SCHEME_LABEL[po.scheme]}</td>
                  <td className="price">{rupiah(po.grandTotal)}</td>
                  <td><StatusBadge status={po.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="muted" style={{ margin: 0 }}>Tidak ada PO yang cocok.</p>}
      </div>
    </div>
  );
}
