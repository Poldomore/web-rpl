import Link from 'next/link';
import { CartProvider } from '@/components/cart';
import { Header, Logo } from '@/components/shop';
import { getSetting } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const announcement = getSetting('ANNOUNCEMENT_TEXT');
  return (
    <CartProvider>
      {announcement && <div className="announce">{announcement}</div>}
      <Header />
      <main>{children}</main>
      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <Logo />
            <p className="footer-tag">Katering rumahan · sekali kirim atau langganan</p>
          </div>
          <nav className="footer-links" aria-label="Footer">
            <Link href="/paket">Paket</Link>
            <Link href="/keranjang">Keranjang</Link>
            <Link href="/#keunggulan">Tentang</Link>
          </nav>
          <div className="footer-copy">© {new Date().getFullYear()} Masakin</div>
        </div>
      </footer>
    </CartProvider>
  );
}
