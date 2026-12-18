import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from './icons';

export type CartItem = {
  packageId: string; slug: string; name: string; imageUrl: string;
  pricePerPortion: number; contractPricePerPortion: number | null; qty: number;
};
type Toast = { id: number; text: string; link?: boolean };

const KEY = 'masakin_cart';
export const MAX_QTY = 50;

/*
 * Astro hydrates each island as its own React root, so a Context provider cannot span the page.
 * The cart lives in this module instead: every island on a page imports the same instance.
 */
type State = { items: CartItem[]; ready: boolean; toasts: Toast[] };
const SERVER: State = { items: [], ready: false, toasts: [] };
let state = SERVER;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!state.ready) {
    let items: CartItem[] = [];
    try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { /* corrupt storage: start empty */ }
    set({ items, ready: true });
  }
  return () => { listeners.delete(l); };
}

function save(fn: (prev: CartItem[]) => CartItem[]) {
  const items = fn(state.items);
  localStorage.setItem(KEY, JSON.stringify(items));
  set({ items });
}

function toast(text: string, link?: boolean) {
  const id = Date.now();
  set({ toasts: [...state.toasts, { id, text, link }] });
  setTimeout(() => set({ toasts: state.toasts.filter((x) => x.id !== id) }), 3500);
}

const actions = {
  add: (item: Omit<CartItem, 'qty'>, qty: number, withLink?: boolean) => {
    save((prev) => {
      const found = prev.find((i) => i.packageId === item.packageId);
      if (found) return prev.map((i) => (i === found ? { ...i, ...item, qty: Math.min(MAX_QTY, i.qty + qty) } : i));
      return [...prev, { ...item, qty: Math.min(MAX_QTY, qty) }];
    });
    toast('Ditambahkan ke keranjang', withLink);
  },
  setQty: (id: string, qty: number) => save((prev) => prev.map((i) => (i.packageId === id ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i))),
  remove: (id: string) => save((prev) => prev.filter((i) => i.packageId !== id)),
  replace: (next: CartItem[]) => save(() => next),
  clear: () => save(() => []),
};

const useStore = () => useSyncExternalStore(subscribe, () => state, () => SERVER);

export function useCart() {
  const { items, ready } = useStore();
  return { items, ready, count: items.reduce((s, i) => s + i.qty, 0), ...actions };
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <span>✓ {t.text}</span>
          {t.link && <a href="/keranjang">Lihat keranjang</a>}
        </div>
      ))}
    </div>
  );
}

/** Re-checks cart prices against the server (PRD K-8). Returns a notice when something changed. */
export function useRevalidatedCart() {
  const { items, ready, replace } = useCart();
  const [notice, setNotice] = useState('');
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!ready || checked) return;
    if (!items.length) { setChecked(true); return; }
    fetch('/api/packages?ids=' + items.map((i) => i.packageId).join(','))
      .then((r) => r.json())
      .then((rows: (Omit<CartItem, 'qty' | 'packageId'> & { id: string })[]) => {
        const byId = new Map(rows.map((r) => [r.id, r]));
        const msgs: string[] = [];
        const next = items.flatMap((i) => {
          const p = byId.get(i.packageId);
          if (!p) { msgs.push(`${i.name} sudah tidak tersedia dan dihapus dari keranjang.`); return []; }
          if (p.pricePerPortion !== i.pricePerPortion || p.contractPricePerPortion !== i.contractPricePerPortion) msgs.push(`Harga ${p.name} sudah diperbarui.`);
          return [{ ...i, name: p.name, slug: p.slug, imageUrl: p.imageUrl, pricePerPortion: p.pricePerPortion, contractPricePerPortion: p.contractPricePerPortion }];
        });
        if (msgs.length) { replace(next); setNotice(msgs.join(' ')); }
      })
      .catch(() => { /* offline: server re-prices at checkout anyway */ })
      .finally(() => setChecked(true));
  }, [ready, checked, items, replace]);
  return { notice, checked };
}

export function CartLink() {
  const { count } = useCart();
  return (
    <a href="/keranjang" className="cart-link" aria-label={`Keranjang, ${count} porsi`}>
      <Icon name="bag" size={20} />
      {count > 0 && <span className="cart-badge">{count}</span>}
    </a>
  );
}

export function QtyStepper({ value, onChange, small, label = 'Jumlah porsi' }: { value: number; onChange: (n: number) => void; small?: boolean; label?: string }) {
  return (
    <div className={'qty' + (small ? ' qty-sm' : '')} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Kurangi porsi">−</button>
      <input type="number" inputMode="numeric" min={1} max={MAX_QTY} value={value} aria-label={label}
        onChange={(e) => onChange(Math.max(1, Math.min(MAX_QTY, parseInt(e.target.value) || 1)))} />
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= MAX_QTY} aria-label="Tambah porsi">+</button>
    </div>
  );
}
