import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { activePackageBySlug, contractDays } from '@/lib/db';
import { rupiah } from '@/lib/format';
import { AddToCart } from '@/components/shop';
import { Icon } from '@/components/icons';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = activePackageBySlug((await params).slug);
  if (!p) return { title: 'Paket tidak ditemukan' };
  return { title: p.name, description: p.description, openGraph: { title: `${p.name} · Masakin`, description: p.description, images: [p.imageUrl] } };
}

export default async function DetailPaket({ params }: Props) {
  const p = activePackageBySlug((await params).slug);
  if (!p) notFound();
  const contents: string[] = JSON.parse(p.contents);
  const days = contractDays();
  const contract = p.contractPricePerPortion ?? p.pricePerPortion;
  return (
    <section className="section">
      <div className="container" style={{ display: 'grid', gap: 28 }}>
        <Link href="/paket" className="back-link"><Icon name="arrowLeft" /> Kembali ke paket</Link>
        <div className="detail">
          <div style={{ display: 'grid', gap: 12 }}>
            <img className="detail-img" src={p.imageUrl} alt={`Foto paket ${p.name}`} />
            <span className="row small muted"><Icon name="leaf" size={16} /> Dimasak pada hari kirim</span>
          </div>
          <div style={{ display: 'grid', gap: 18 }}>
            <span className="overline">Paket {p.category}</span>
            <h1 className="h1">{p.name}</h1>
            <div className="detail-price">{rupiah(p.pricePerPortion)} <span className="muted small" style={{ fontWeight: 400 }}>/porsi</span></div>
            <p className="muted" style={{ margin: 0 }}>{p.description}</p>
            <hr className="divider" />
            <div className="info">
              <Icon name="calendar" />
              <div>
                <strong>Kontrak 1 bulan: {rupiah(contract)}/porsi/hari</strong>
                <span>Diantar setiap hari selama {days} hari ({rupiah(contract * days)} per porsi). Pilih skemanya saat checkout.</span>
              </div>
            </div>
            <AddToCart pkg={p} />
            <span className="hint">Variasi menu harian untuk kontrak bisa dibahas dengan owner via WhatsApp.</span>
          </div>
        </div>
        <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <h2 className="h3">Isi paket</h2>
          <ul className="contents">{contents.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
