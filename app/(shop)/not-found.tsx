import Link from 'next/link';
import { Icon } from '@/components/icons';

export default function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <div className="card empty center-card">
          <div className="empty-icon"><Icon name="cloche" size={24} /></div>
          <h1 className="h2">Halaman tidak ditemukan</h1>
          <p className="muted">Paket ini mungkin sudah tidak tersedia.</p>
          <Link href="/paket" className="btn btn-primary">Lihat paket</Link>
        </div>
      </div>
    </section>
  );
}
