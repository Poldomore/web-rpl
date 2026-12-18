import Link from 'next/link';
import type { Metadata } from 'next';
import { activePackages, contractDays } from '@/lib/db';
import { PackageCard } from '@/components/shop';
import { Icon } from '@/components/icons';

export const metadata: Metadata = { title: 'Pilih Paket', description: 'Bandingkan semua paket katering Masakin dan pilih yang paling cocok.' };

export default async function PaketPage({ searchParams }: { searchParams: Promise<{ kategori?: string; q?: string }> }) {
  const { kategori, q = '' } = await searchParams;
  const all = activePackages();
  const categories = [...new Set(all.map((p) => p.category))];
  const term = q.trim().toLowerCase();
  const list = all.filter((p) => (!kategori || p.category === kategori) && (!term || p.name.toLowerCase().includes(term)));
  const href = (k?: string) => '/paket' + (k ? `?kategori=${encodeURIComponent(k)}` : '');

  return (
    <section className="section">
      <div className="container" style={{ display: 'grid', gap: 24 }}>
        <Link href="/" className="back-link"><Icon name="arrowLeft" /> Beranda</Link>
        <div className="page-head">
          <span className="overline">Paket Masakin</span>
          <h1 className="h1">Pilih paket rumahan</h1>
          <p>Harga per porsi untuk sekali kirim. Harga kontrak bulanan ada di halaman detail.</p>
        </div>
        <div className="info">
          <Icon name="calendar" />
          <div><strong>Satu waktu atau kontrak {contractDays()} hari</strong><span>Skema pembelian dan DP 50% / lunas dipilih saat checkout.</span></div>
        </div>
        <div className="between">
          {categories.length > 1 ? (
            <nav className="pills" aria-label="Filter kategori">
              <Link className="pill" href={href()} aria-current={!kategori ? 'page' : undefined}>Semua paket</Link>
              {categories.map((c) => <Link key={c} className="pill" href={href(c)} aria-current={kategori === c ? 'page' : undefined}>{c}</Link>)}
            </nav>
          ) : <span />}
          <form className="search" role="search" style={{ width: 'min(100%, 320px)' }}>
            {kategori && <input type="hidden" name="kategori" value={kategori} />}
            <Icon name="search" />
            <label htmlFor="q" className="sr-only">Cari paket</label>
            <input className="input" id="q" name="q" type="search" placeholder="Cari paket" defaultValue={q} />
          </form>
        </div>
        <strong style={{ color: 'var(--green)' }}>{list.length} paket tersedia</strong>
        {list.length ? (
          <div className="grid-4">{list.map((p) => <PackageCard key={p.id} pkg={p} />)}</div>
        ) : (
          <div className="card empty">
            <div className="empty-icon"><Icon name="box" size={24} /></div>
            <h2 className="h3">Belum ada paket yang cocok</h2>
            <p className="muted">Coba kata kunci atau kategori lain.</p>
            {(kategori || q) && <Link href="/paket" className="btn btn-secondary">Lihat semua paket</Link>}
          </div>
        )}
      </div>
    </section>
  );
}
