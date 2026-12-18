import Link from 'next/link';
import type { Metadata } from 'next';
import { activePackages } from '@/lib/db';
import { PackageCard } from '@/components/shop';
import { Icon, type IconName } from '@/components/icons';

export const metadata: Metadata = {
  title: { absolute: 'Masakin — Katering Rumahan, Sekali Kirim atau Langganan' },
  openGraph: { title: 'Masakin — Katering Rumahan', description: 'Pilih paket, bayar DP 50% atau lunas, langsung terhubung ke owner via WhatsApp.', images: ['/img/hero.jpg'] },
};

const PERKS: [IconName, string, string][] = [
  ['leaf', 'Bahan segar', 'Disiapkan pada hari kirim'],
  ['cloche', 'Masakan rumahan', 'Bumbu diracik dari dapur kami'],
  ['calendar', 'Sekali kirim atau langganan', 'Kontrak 1 bulan, diantar tiap hari'],
];

export default function Home() {
  const featured = activePackages().filter((p) => p.isFeatured).slice(0, 4);
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-card">
            <div className="hero-text">
              <span className="overline">Katering rumahan · Paket harian & bulanan</span>
              <h1 className="hero-title">Rasa rumah, <em>siap santap.</em></h1>
              <p>Pilih paket favoritmu, kirim sekali atau langganan sebulan penuh. Bayar DP 50% atau lunas, lalu owner kami menghubungimu via WhatsApp.</p>
              <div><Link href="/paket" className="btn btn-accent">Lihat paket <Icon name="arrowRight" /></Link></div>
            </div>
            <img className="hero-img" src="/img/hero.jpg" alt="Nasi ayam bakar dengan sambal, tomat, dan jeruk limau dalam kotak" fetchPriority="high" />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="container" style={{ display: 'grid', gap: 28 }}>
          <div className="between" style={{ alignItems: 'flex-end' }}>
            <div className="page-head">
              <span className="overline">Paket favorit</span>
              <h2 className="h2">Favorit dari dapur kami</h2>
              <p>Empat paket rumahan yang paling sering dipesan.</p>
            </div>
            <Link href="/paket" className="btn btn-secondary">Semua paket <Icon name="arrowRight" /></Link>
          </div>
          {featured.length ? (
            <div className="grid-4">{featured.map((p) => <PackageCard key={p.id} pkg={p} />)}</div>
          ) : (
            <p className="muted">Paket akan segera hadir.</p>
          )}
          <div id="keunggulan" className="perks">
            {PERKS.map(([icon, title, text]) => (
              <div key={title} className="perk">
                <span className="perk-icon"><Icon name={icon} /></span>
                <div><strong>{title}</strong><span>{text}</span></div>
              </div>
            ))}
          </div>
          <div className="cta-band">
            <div>
              <span className="overline">Dari dapur Masakin</span>
              <h2 className="h2">Pesan dulu, kami masak.</h2>
              <p>Pilih kontrak 1 bulan saat checkout: diantar setiap hari, cukup bayar DP 50% dulu.</p>
            </div>
            <Link href="/paket" className="btn btn-accent">Pilih paket <Icon name="arrowRight" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
