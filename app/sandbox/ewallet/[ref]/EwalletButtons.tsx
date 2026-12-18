'use client';
import { useState } from 'react';

export default function EwalletButtons({ gatewayRef, poNumber, pending }: { gatewayRef: string; poNumber: string; pending: boolean }) {
  const [busy, setBusy] = useState(false);
  async function go(outcome: 'PAID' | 'FAILED') {
    setBusy(true);
    await fetch('/api/sandbox/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gatewayRef, outcome }) });
    location.href = `/bayar/${poNumber}`;
  }
  if (!pending) return <a className="btn btn-primary" href={`/bayar/${poNumber}`}>Kembali ke Masakin</a>;
  return (
    <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
      <button className="btn btn-primary" onClick={() => go('PAID')} disabled={busy}>Bayar</button>
      <button className="btn btn-danger" onClick={() => go('FAILED')} disabled={busy}>Tolak</button>
    </div>
  );
}
