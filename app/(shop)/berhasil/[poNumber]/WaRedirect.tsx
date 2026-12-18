'use client';
import { useEffect, useState } from 'react';
import { useCart } from '@/components/cart';

export default function WaRedirect({ url }: { url: string }) {
  const { ready, clear } = useCart();
  const [left, setLeft] = useState(5);
  const [cancelled, setCancelled] = useState(false);

  // PRD S-7: empty the cart (and the saved checkout form) once the PO is paid.
  useEffect(() => {
    if (!ready) return;
    clear();
    localStorage.removeItem('masakin_checkout');
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (cancelled) return;
    if (left === 0) { location.href = url; return; }
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left, cancelled, url]);

  return (
    <div className="stack">
      <a href={url} className="btn btn-primary btn-block" style={{ background: '#1f7a46' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" /></svg>
        Hubungi owner via WhatsApp
      </a>
      {!cancelled ? (
        <p className="muted small" role="status" style={{ margin: 0 }}>
          Membuka WhatsApp dalam {left} detik…{' '}
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setCancelled(true)}>Batal</button>
        </p>
      ) : (
        <p className="muted small" style={{ margin: 0 }}>Pengalihan otomatis dibatalkan.</p>
      )}
    </div>
  );
}
