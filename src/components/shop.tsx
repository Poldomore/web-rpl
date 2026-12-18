import { useState } from 'react';
import { QtyStepper, useCart, type CartItem } from './cart';
import { Icon } from './icons';
import { rupiah } from '@/lib/format';
import type { Package } from '@/lib/db';

export type CardPackage = Pick<Package, 'id' | 'slug' | 'name' | 'category' | 'description' | 'imageUrl' | 'pricePerPortion' | 'contractPricePerPortion'>;
type CartPackage = Omit<CartItem, 'qty'>;

/** Only the fields the cart needs, so islands don't serialize whole DB rows into the page. */
export const toCartItem = (p: CardPackage): CartPackage => ({
  packageId: p.id, slug: p.slug, name: p.name, imageUrl: p.imageUrl, pricePerPortion: p.pricePerPortion, contractPricePerPortion: p.contractPricePerPortion,
});

/** The "+" button on a package card. */
export function AddOneButton({ item }: { item: CartPackage }) {
  const { add } = useCart();
  return (
    <button className="icon-btn" type="button" aria-label={`Tambah 1 porsi ${item.name} ke keranjang`} onClick={() => add(item, 1)}>
      <Icon name="plus" />
    </button>
  );
}

export function AddToCart({ item }: { item: CartPackage }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  return (
    <div className="stack">
      <div className="between">
        <span className="label">Jumlah porsi</span>
        <QtyStepper value={qty} onChange={setQty} />
      </div>
      <button className="btn btn-primary btn-block" type="button" onClick={() => add(item, qty, true)}>
        Tambah ke keranjang · {rupiah(item.pricePerPortion * qty)} <Icon name="arrowRight" />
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
