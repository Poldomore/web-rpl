'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { rupiah, METHOD_LABEL, type PayMethod } from '@/lib/format';

type Tx = { status: string; method: string; amount: number; expiresAt: string | null; redirectUrl: string | null; gatewayRef: string };

export default function PayPanel({ poNumber, poStatus, tx, qr, sandbox }: { poNumber: string; poStatus: string; tx: Tx | null; qr: string | null; sandbox: boolean }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = poStatus === 'PENDING_PAYMENT' && tx?.status === 'PENDING';

  // Poll the server every 5s; the webhook is the source of truth (PRD B-3, B-6).
  useEffect(() => {
    if (!pending) return;
    const check = async () => {
      const r = await fetch(`/api/po/${poNumber}/status`, { cache: 'no-store' }).then((x) => x.json()).catch(() => null);
      if (!r) return;
      if (r.status === 'DP_PAID' || r.status === 'PAID_FULL') router.replace(`/berhasil/${poNumber}`);
      else if (r.txStatus !== 'PENDING' || r.status !== 'PENDING_PAYMENT') router.refresh();
    };
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, [pending, poNumber, router]);

  useEffect(() => {
    if (!pending || !tx?.expiresAt) return;
    const tick = () => {
      const s = Math.max(0, Math.round((Date.parse(tx.expiresAt!) - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) router.refresh();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [pending, tx?.expiresAt, router]);

  async function retry() {
    setBusy(true); setError('');
    const r = await fetch(`/api/po/${poNumber}/retry`, { method: 'POST' });
    if (!r.ok) setError((await r.json().catch(() => ({}))).error || 'Gagal membuat transaksi baru.');
    router.refresh();
    setBusy(false);
  }

  async function simulate(outcome: 'PAID' | 'FAILED') {
    setBusy(true);
    await fetch('/api/sandbox/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gatewayRef: tx!.gatewayRef, outcome }) });
    if (outcome === 'PAID') router.replace(`/berhasil/${poNumber}`);
    else router.refresh();
    setBusy(false);
  }

  const methodName = tx ? METHOD_LABEL[tx.method as PayMethod] ?? tx.method : '';

  if (poStatus === 'EXPIRED' || poStatus === 'CANCELLED') {
    return (
      <div className="card card-pad center-card stack">
        <h1 className="h2">{poStatus === 'EXPIRED' ? 'Pesanan kedaluwarsa' : 'Pesanan dibatalkan'}</h1>
        <p className="muted">PO {poNumber} tidak bisa dibayar lagi. Silakan buat pesanan baru.</p>
        <Link href="/checkout" className="btn btn-primary">Buat pesanan baru</Link>
      </div>
    );
  }

  if (!pending) {
    const expired = tx?.status === 'EXPIRED';
    return (
      <div className="card card-pad center-card stack" role="alert">
        <div className="success-icon" style={{ background: "var(--danger-100)", color: "var(--danger)", fontSize: 32, fontWeight: 800 }} aria-hidden="true">!</div>
        <h1 className="h2">{expired ? 'Waktu pembayaran habis' : 'Pembayaran gagal'}</h1>
        <p className="muted">PO <strong>{poNumber}</strong> masih menunggu pembayaran. Coba lagi dengan metode yang sama, atau ganti metode.</p>
        {error && <div className="alert">{error}</div>}
        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={retry} disabled={busy}>{busy ? 'Memproses…' : 'Coba lagi'}</button>
          <Link href="/checkout" className="btn btn-secondary">Ganti metode</Link>
        </div>
      </div>
    );
  }

  const mm = left === null ? '--' : String(Math.floor(left / 60)).padStart(2, '0');
  const ss = left === null ? '--' : String(left % 60).padStart(2, '0');

  return (
    <div className="card card-pad center-card stack">
      <span className="overline">Menunggu pembayaran</span>
      <h1 className="h2">Bayar {rupiah(tx!.amount)}</h1>
      <p className="muted" style={{ margin: 0 }}>No. PO <strong>{poNumber}</strong> · {methodName}</p>
      {qr ? (
        <>
          <img className="qr" src={qr} alt={`Kode QRIS untuk membayar ${rupiah(tx!.amount)}`} />
          <p className="muted small" style={{ margin: 0 }}>Scan kode ini dari aplikasi bank atau e-wallet apa pun.</p>
        </>
      ) : (
        <>
          <p style={{ margin: 0 }}>Lanjutkan pembayaran di aplikasi {methodName}. Setelah selesai, kembali ke halaman ini.</p>
          {tx!.redirectUrl && <a href={tx!.redirectUrl} className="btn btn-primary">Buka {methodName}</a>}
        </>
      )}
      <div>
        <div className="muted small">Bayar sebelum</div>
        <div className="timer" aria-live="off">{mm}:{ss}</div>
      </div>
      <p className="hint" role="status">Status diperbarui otomatis. Jangan tutup halaman ini.</p>
      {sandbox && (
        <div className="sandbox stack" style={{ textAlign: 'left' }}>
          <strong>Mode sandbox</strong>
          <p className="small" style={{ margin: 0 }}>Gateway pembayaran belum dipilih. Tombol ini mensimulasikan webhook dari gateway.</p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn-accent btn-sm" onClick={() => simulate('PAID')} disabled={busy}>Simulasikan berhasil</button>
            <button className="btn btn-danger btn-sm" onClick={() => simulate('FAILED')} disabled={busy}>Simulasikan gagal</button>
          </div>
        </div>
      )}
      <Link href="/checkout" className="btn btn-quiet">Ganti metode</Link>
    </div>
  );
}
