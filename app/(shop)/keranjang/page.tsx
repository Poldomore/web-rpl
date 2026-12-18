'use client';
import Link from 'next/link';
import { QtyStepper, useCart, useRevalidatedCart } from '@/components/cart';
import { CheckoutSteps } from '@/components/shop';
import { Icon } from '@/components/icons';
import { rupiah } from '@/lib/format';

export default function KeranjangPage() {
  const { items, ready, count, setQty, remove } = useCart();
  const { notice } = useRevalidatedCart();
  const subtotal = items.reduce((s, i) => s + i.pricePerPortion * i.qty, 0);

  if (!ready) return <section className="section"><div className="container muted">Memuat keranjang…</div></section>;

  return (
    <section className="section">
      <div className="container" style={{ display: 'grid', gap: 24 }}>
        <CheckoutSteps current={0} />
        <div className="page-head">
          <span className="overline">Pesananmu</span>
          <h1 className="h1">Keranjang</h1>
          <p>Periksa paket dan jumlah porsi sebelum lanjut.</p>
        </div>
        {notice && <div className="alert alert-warn" role="alert">{notice}</div>}
        {!items.length ? (
          <div className="card empty">
            <div className="empty-icon"><Icon name="bag" size={24} /></div>
            <h2 className="h3">Keranjang masih kosong</h2>
            <p className="muted">Yuk pilih paket makanan dulu.</p>
            <Link href="/paket" className="btn btn-primary">Pilih paket <Icon name="arrowRight" /></Link>
          </div>
        ) : (
          <div className="layout-2">
            <div className="card card-pad">
              <div className="between" style={{ paddingBottom: 18 }}>
                <h2 className="title">Pesananmu</h2>
                <span className="badge badge-soft">{items.length} paket · {count} porsi</span>
              </div>
              {items.map((i) => (
                <div key={i.packageId} className="cart-item">
                  <img src={i.imageUrl} alt="" />
                  <div style={{ display: 'grid', gap: 2 }}>
                    <Link href={`/paket/${i.slug}`} className="cart-name">{i.name}</Link>
                    <span className="muted small">{rupiah(i.pricePerPortion)} /porsi</span>
                    <strong className="price">{rupiah(i.pricePerPortion * i.qty)}</strong>
                  </div>
                  <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <QtyStepper small value={i.qty} onChange={(n) => setQty(i.packageId, n)} label={`Jumlah porsi ${i.name}`} />
                    <button type="button" className="btn btn-quiet btn-sm" style={{ color: 'var(--danger)' }} onClick={() => remove(i.packageId)} aria-label={`Hapus ${i.name}`}>Hapus</button>
                  </div>
                </div>
              ))}
              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
                <Link href="/paket" className="back-link"><Icon name="arrowRight" /> Tambah paket lain</Link>
              </div>
            </div>
            <aside className="card card-pad summary">
              <h2 className="h3">Ringkasan pesanan</h2>
              <div className="info">
                <Icon name="calendar" />
                <div><strong>Pilih skema saat checkout</strong><span>Satu waktu atau kontrak 1 bulan, DP 50% atau lunas.</span></div>
              </div>
              <div className="summary-row"><span>Subtotal · {count} porsi</span><span>{rupiah(subtotal)}</span></div>
              <div className="summary-row summary-total"><span>Total sekali kirim</span><span>{rupiah(subtotal)}</span></div>
              <Link href="/checkout" className="btn btn-primary btn-block">Lanjut checkout <Icon name="arrowRight" /></Link>
              <span className="hint">Ongkir (jika ada) dibahas dengan owner via WhatsApp.</span>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
