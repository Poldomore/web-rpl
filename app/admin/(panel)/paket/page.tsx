import Link from 'next/link';
import { db, type Package } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { rupiah } from '@/lib/format';
import { Icon } from '@/components/icons';
import { PageHead } from '../ui';

type SP = { q?: string; status?: string };

export default async function KelolaPaket({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const { q = '', status = '' } = await searchParams;
  const where = ['archivedAt IS NULL'];
  const args: string[] = [];
  if (status === 'aktif') where.push('isActive = 1');
  if (status === 'draf') where.push('isActive = 0');
  if (status === 'arsip') where[0] = 'archivedAt IS NOT NULL';
  if (q.trim()) { where.push('(name LIKE ? OR category LIKE ?)'); args.push(`%${q.trim()}%`, `%${q.trim()}%`); }
  const rows = db.prepare(`SELECT * FROM Package WHERE ${where.join(' AND ')} ORDER BY sortOrder, name`).all(...args) as Package[];
  const tabs = [['', 'Semua'], ['aktif', 'Aktif'], ['draf', 'Draf'], ['arsip', 'Arsip']];
  const href = (s: string) => `/admin/paket?${new URLSearchParams({ ...(q && { q }), ...(s && { status: s }) })}`;

  return (
    <div className="stack" style={{ gap: 24 }}>
      <PageHead overline="Katalog dapur" title="Kelola Paket" sub="Atur isi paket, harga, dan ketersediaan."
        action={<Link href="/admin/paket/baru" className="btn btn-primary">Tambah paket <Icon name="arrowRight" /></Link>} />
      <div className="between">
        <form className="search" role="search" style={{ width: 'min(100%, 340px)' }}>
          {status && <input type="hidden" name="status" value={status} />}
          <Icon name="search" />
          <label htmlFor="q" className="sr-only">Cari paket</label>
          <input className="input" id="q" name="q" type="search" defaultValue={q} placeholder="Cari nama atau kategori" />
        </form>
        <nav className="pills" aria-label="Filter status">
          {tabs.map(([v, l]) => <Link key={v} href={href(v)} className="pill" aria-current={status === v ? 'page' : undefined}>{l}</Link>)}
        </nav>
      </div>
      <div className="card card-pad table-wrap">
        {rows.length ? (
          <table className="table">
            <thead><tr><th>Paket</th><th>Harga</th><th>Kontrak /hari</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="row">
                      <img className="thumb" src={p.imageUrl} alt="" />
                      <div><Link href={`/admin/paket/${p.id}`}>{p.name}</Link><div className="muted small">{p.category}{p.isFeatured ? ' · ★ Unggulan' : ''}</div></div>
                    </div>
                  </td>
                  <td className="price">{rupiah(p.pricePerPortion)}</td>
                  <td>{p.contractPricePerPortion ? rupiah(p.contractPricePerPortion) : '-'}</td>
                  <td>{p.archivedAt ? <span className="badge badge-EXPIRED">Arsip</span> : p.isActive ? <span className="badge badge-active">Aktif</span> : <span className="badge badge-draft">Draf</span>}</td>
                  <td><Link href={`/admin/paket/${p.id}`} className="row small" style={{ gap: 6, fontWeight: 600 }}><Icon name="pencil" size={15} /> Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="muted" style={{ margin: 0 }}>Tidak ada paket.</p>}
      </div>
    </div>
  );
}
