'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { CartLink, QtyStepper, useCart } from './cart';
import { Icon } from './icons';
import { rupiah } from '@/lib/format';
import type { Package } from '@/lib/db';

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Masakin, ke beranda">
      <Icon name="cloche" size={26} />Masakin
    </Link>
  );
}

export function Header() {
  const path = usePathname();
  const nav = [['/', 'Beranda'], ['/paket', 'Paket']];
  return (
    <header className="header">
      <div className="container header-inner">
        <Logo />
        <nav className="nav pills" aria-label="Utama">
          {nav.map(([href, label]) => (
            <Link key={href} className="pill" href={href} aria-current={(href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <CartLink />
      </div>
    </header>
  );
}

export type CardPackage = Pick<Package, 'id' | 'slug' | 'name' | 'category' | 'description' | 'imageUrl' | 'pricePerPortion' | 'contractPricePerPortion'>;

const toCartItem = (p: CardPackage) => ({
  packageId: p.id, slug: p.slug, name: p.name, imageUrl: p.imageUrl, pricePerPortion: p.pricePerPortion, contractPricePerPortion: p.contractPricePerPortion,
});

export function PackageCard({ pkg }: { pkg: CardPackage }) {
  const { add } = useCart();
  return (
    <article className="card pkg">
      <img className="pkg-img" src={pkg.imageUrl} alt="" loading="lazy" />
      <div className="pkg-body">
        <span className="overline">{pkg.category}</span>
        <Link className="pkg-name" href={`/paket/${pkg.slug}`}>{pkg.name}</Link>
        <p className="pkg-desc">{pkg.description}</p>
        <div className="pkg-foot">
          <span className="price">{rupiah(pkg.pricePerPortion)}</span>
          <button className="icon-btn" type="button" aria-label={`Tambah 1 porsi ${pkg.name} ke keranjang`} onClick={() => add(toCartItem(pkg), 1)}>
            <Icon name="plus" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function AddToCart({ pkg }: { pkg: CardPackage }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  return (
    <div className="stack">
      <div className="between">
        <span className="label">Jumlah porsi</span>
        <QtyStepper value={qty} onChange={setQty} />
      </div>
      <button className="btn btn-primary btn-block" type="button" onClick={() => add(toCartItem(pkg), qty, true)}>
        Tambah ke keranjang · {rupiah(pkg.pricePerPortion * qty)} <Icon name="arrowRight" />
      </button>
    </div>
  );
}

export function CheckoutSteps({ current }: { current: 0 | 1 | 2 }) {
  const steps = ['Keranjang', 'Checkout', 'Bayar'];
  return (
    <ol className="steps" aria-label="Langkah pemesanan">
      {steps.map((s, i) => (
        <li key={s}>
          {i > 0 && <span aria-hidden="true">›</span>}
          <span aria-current={i === current ? 'step' : undefined}>
            <span className="step-num">{i < current ? <Icon name="check" size={12} /> : i + 1}</span>{s}
          </span>
        </li>
      ))}
    </ol>
  );
}
