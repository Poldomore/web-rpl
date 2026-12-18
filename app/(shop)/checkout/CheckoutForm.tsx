'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart, useRevalidatedCart } from '@/components/cart';
import { CheckoutSteps } from '@/components/shop';
import { Icon, type IconName } from '@/components/icons';
import { computeTotals, unitPrice, type PaymentOption, type Scheme } from '@/lib/pricing';
import { addDays, formatDate, normalizePhone, rupiah, SCHEME_LABEL, PAYMENT_LABEL, METHOD_LABEL, type PayMethod } from '@/lib/format';

const FORM_KEY = 'masakin_checkout'; // keeps the form filled for "Ganti metode" (PRD B-5)
const EWALLETS: PayMethod[] = ['GOPAY', 'OVO', 'DANA', 'SHOPEEPAY'];

type Form = {
  recipientName: string; phone: string; address: string; notes: string;
  scheme: Scheme; date: string; paymentOption: PaymentOption; paymentMethod: PayMethod;
};
const EMPTY: Form = { recipientName: '', phone: '', address: '', notes: '', scheme: 'ONE_TIME', date: '', paymentOption: 'DP_50', paymentMethod: 'QRIS' };

function validate(f: Form, minDate: string) {
  const e: Partial<Record<keyof Form, string>> = {};
  const name = f.recipientName.trim();
  if (name.length < 2 || name.length > 100) e.recipientName = 'Nama penerima wajib diisi (2–100 karakter).';
  if (!normalizePhone(f.phone)) e.phone = 'Gunakan nomor WhatsApp yang valid, mis. 0812xxxxxxxx.';
  const addr = f.address.trim();
  if (addr.length < 10 || addr.length > 500) e.address = 'Alamat wajib diisi lengkap (10–500 karakter).';
  if (f.notes.length > 300) e.notes = 'Catatan maksimal 300 karakter.';
  if (!f.date) e.date = f.scheme === 'CONTRACT' ? 'Pilih tanggal mulai.' : 'Pilih tanggal kirim.';
  else if (f.date < minDate) e.date = `Tanggal paling cepat ${formatDate(minDate)}.`;
  return e;
}

export default function CheckoutForm({ minDate, contractDays }: { minDate: string; contractDays: number }) {
  const router = useRouter();
  const { items, ready } = useCart();
  const { notice, checked } = useRevalidatedCart();
  const [f, setF] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { setF({ ...EMPTY, ...JSON.parse(localStorage.getItem(FORM_KEY) || '{}') }); } catch { /* ignore */ }
  }, []);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((prev) => {
      const next = { ...prev, [k]: v };
      localStorage.setItem(FORM_KEY, JSON.stringify(next));
      return next;
    });
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const totals = computeTotals(items, f.scheme, f.paymentOption, contractDays);
  const isEwallet = f.paymentMethod !== 'QRIS';

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate(f, minDate);
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`f-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setServerError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, items: items.map((i) => ({ packageId: i.packageId, qty: i.qty })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat pesanan.');
      router.push(`/bayar/${data.poNumber}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
      setBusy(false);
    }
  }

  if (!ready) return <section className="section"><div className="container muted">Memuat…</div></section>;
  if (!items.length) {
    return (
      <section className="section"><div className="container">
        <div className="card empty center-card">
          <div className="empty-icon"><Icon name="bag" size={24} /></div>
          <h1 className="h3">Keranjang masih kosong</h1>
          <p className="muted">Tambahkan paket dulu sebelum checkout.</p>
          <Link href="/paket" className="btn btn-primary">Pilih paket <Icon name="arrowRight" /></Link>
        </div>
      </div></section>
    );
  }

  const err = (k: keyof Form) => errors[k] && <span id={`e-${k}`} className="error-text">{errors[k]}</span>;
  const aria = (k: keyof Form) => ({ id: `f-${k}`, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `e-${k}` : undefined });
  const option = <T extends string>(name: string, value: T, current: T, onPick: () => void, icon: IconName, title: string, sub: string) => (
    <label className="option" key={value}>
      <input type="radio" name={name} checked={current === value} onChange={onPick} />
      <span className="option-icon"><Icon name={icon} /></span>
      <span className="option-text"><strong>{title}</strong><span>{sub}</span></span>
      <span className="option-check"><Icon name="check" size={14} /></span>
    </label>
  );

  return (
    <section className="section">
      <form className="container" style={{ display: 'grid', gap: 24 }} onSubmit={submit} noValidate>
        <CheckoutSteps current={1} />
        <div className="page-head">
          <span className="overline">Langkah terakhir</span>
          <h1 className="h1">Checkout</h1>
          <p>Lengkapi alamat, pilih skema pembelian, lalu bayar.</p>
        </div>
        {notice && <div className="alert alert-warn" role="alert">{notice}</div>}

        <div className="layout-2">
          <div style={{ display: 'grid', gap: 24 }}>
            <fieldset className="card card-pad form-section" style={{ margin: 0 }}>
              <legend className="sr-only">Informasi pengiriman</legend>
              <h2 className="title" aria-hidden="true"><Icon name="pin" /> Informasi pengiriman</h2>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="f-recipientName">Nama penerima</label>
                  <input className="input" {...aria('recipientName')} autoComplete="name" maxLength={100} placeholder="Masukkan nama" value={f.recipientName} onChange={(e) => set('recipientName', e.target.value)} />
                  {err('recipientName')}
                </div>
                <div className="field">
                  <label htmlFor="f-phone">Nomor WhatsApp</label>
                  <input className="input" {...aria('phone')} type="tel" autoComplete="tel" inputMode="tel" placeholder="0812 xxxx xxxx" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
                  {err('phone')}
                </div>
              </div>
              <div className="field">
                <label htmlFor="f-address">Alamat pengiriman</label>
                <textarea className="input" {...aria('address')} autoComplete="street-address" maxLength={500} rows={2} placeholder="Nama jalan, nomor rumah, kelurahan, kota" value={f.address} onChange={(e) => set('address', e.target.value)} />
                {err('address')}
              </div>
              <div className="field">
                <label htmlFor="f-notes">Catatan kurir (opsional)</label>
                <input className="input" {...aria('notes')} maxLength={300} placeholder="Patokan rumah, jam antar, dll." value={f.notes} onChange={(e) => set('notes', e.target.value)} />
                {err('notes')}
              </div>
            </fieldset>

            <fieldset className="card card-pad form-section" style={{ margin: 0 }}>
              <legend className="sr-only">Skema pembelian</legend>
              <h2 className="title" aria-hidden="true"><Icon name="calendar" /> Skema pembelian</h2>
              <div className="options">
                {option('scheme', 'ONE_TIME', f.scheme, () => set('scheme', 'ONE_TIME'), 'truck', 'Satu waktu', 'Sekali kirim di satu tanggal')}
                {option('scheme', 'CONTRACT', f.scheme, () => set('scheme', 'CONTRACT'), 'calendar', 'Kontrak 1 bulan', `Diantar setiap hari selama ${contractDays} hari`)}
              </div>
              <div className="field" style={{ maxWidth: 320 }}>
                <label htmlFor="f-date">{f.scheme === 'CONTRACT' ? 'Tanggal mulai' : 'Tanggal kirim'}</label>
                <input className="input" {...aria('date')} type="date" min={minDate} value={f.date} onChange={(e) => set('date', e.target.value)} />
                {err('date') || <span className="hint">Paling cepat {formatDate(minDate)}.</span>}
              </div>
              {f.scheme === 'CONTRACT' && f.date >= minDate && (
                <div className="info">
                  <Icon name="calendar" />
                  <div><strong>{contractDays} hari pengantaran</strong><span>{formatDate(f.date)} – {formatDate(addDays(f.date, contractDays - 1))}</span></div>
                </div>
              )}
            </fieldset>

            <fieldset className="card card-pad form-section" style={{ margin: 0 }}>
              <legend className="sr-only">Pembayaran</legend>
              <h2 className="title" aria-hidden="true"><Icon name="wallet" /> Pembayaran</h2>
              <div className="label" id="lbl-nominal">Nominal</div>
              <div className="options" role="radiogroup" aria-labelledby="lbl-nominal">
                {option('paymentOption', 'DP_50', f.paymentOption, () => set('paymentOption', 'DP_50'), 'banknote', 'DP 50%', `Bayar ${rupiah(Math.ceil(totals.grandTotal * 0.5))} sekarang`)}
                {option('paymentOption', 'FULL', f.paymentOption, () => set('paymentOption', 'FULL'), 'check', 'Lunas', `Bayar ${rupiah(totals.grandTotal)} sekarang`)}
              </div>
              <div className="label" id="lbl-method">Metode pembayaran</div>
              <div className="options" role="radiogroup" aria-labelledby="lbl-method">
                {option('methodType', 'QRIS', isEwallet ? 'EWALLET' : 'QRIS', () => set('paymentMethod', 'QRIS'), 'qr', 'QRIS', 'Aplikasi bank atau dompet digital')}
                {option('methodType', 'EWALLET', isEwallet ? 'EWALLET' : 'QRIS', () => set('paymentMethod', 'GOPAY'), 'wallet', 'E-wallet', 'GoPay, OVO, DANA, ShopeePay')}
              </div>
              {isEwallet && (
                <div className="pills" role="radiogroup" aria-label="Pilih e-wallet">
                  {EWALLETS.map((m) => (
                    <label key={m} className="option option-compact">
                      <input type="radio" name="ewallet" checked={f.paymentMethod === m} onChange={() => set('paymentMethod', m)} />
                      <span className="option-text"><strong>{METHOD_LABEL[m]}</strong></span>
                      <span className="option-check"><Icon name="check" size={14} /></span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          </div>

          <aside className="card card-pad summary" aria-label="Ringkasan pesanan">
            <h2 className="h3">Ringkasan pesanan</h2>
            {f.date && (
              <div className="info">
                <Icon name="calendar" />
                <div>
                  <strong>{f.scheme === 'CONTRACT' ? `Mulai ${formatDate(f.date)}` : `Kirim ${formatDate(f.date)}`}</strong>
                  <span>{SCHEME_LABEL[f.scheme]}{f.scheme === 'CONTRACT' ? ` · ${contractDays} hari` : ''}</span>
                </div>
              </div>
            )}
            {items.map((i) => (
              <div key={i.packageId} className="summary-row">
                <span>{i.name} × {i.qty}</span>
                <span>{rupiah(unitPrice(i, f.scheme) * i.qty)}{f.scheme === 'CONTRACT' && <span className="muted small">/hari</span>}</span>
              </div>
            ))}
            <div className="summary-row summary-total"><span>Total keseluruhan</span><span>{rupiah(totals.grandTotal)}</span></div>
            <div className="summary-row summary-now" aria-live="polite"><span>Dibayar sekarang</span><span>{rupiah(totals.amountDue)}</span></div>
            {f.paymentOption === 'DP_50' && (
              <div className="summary-row"><span>Sisa pembayaran</span><span>{rupiah(totals.remaining)}</span></div>
            )}
            {serverError && <div className="alert" role="alert">{serverError}</div>}
            <button className="btn btn-primary btn-block" type="submit" disabled={busy || !checked}>
              {busy ? 'Memproses…' : <>Bayar dengan {METHOD_LABEL[f.paymentMethod]} <Icon name="arrowRight" /></>}
            </button>
            <span className="hint">{PAYMENT_LABEL[f.paymentOption]}. Ongkir (jika ada) dibahas dengan owner via WhatsApp.</span>
            <Link href="/keranjang" className="back-link"><Icon name="arrowLeft" /> Kembali ke keranjang</Link>
          </aside>
        </div>
      </form>
    </section>
  );
}
