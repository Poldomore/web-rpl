import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth';
import { Icon } from '@/components/icons';
import { logout } from '../actions';
import AdminNav from './AdminNav';

export const metadata: Metadata = { title: 'Ruang dapur', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const initials = admin.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="logo"><Icon name="cloche" size={26} />Masakin</div>
        <div className="sidebar-sub">Ruang dapur</div>
        <AdminNav />
        <div className="side-push" style={{ flex: 1 }} />
        <a className="side-link side-quiet" href="/" target="_blank" rel="noreferrer"><Icon name="external" /> Lihat situs</a>
        <form action={logout}><button className="side-link side-quiet"><Icon name="logout" /> Keluar</button></form>
      </aside>
      <div className="admin-body">
        <header className="topbar">
          <span className="muted">Workspace Masakin</span>
          <span className="row" style={{ gap: 10 }}><span className="avatar" aria-hidden="true">{initials}</span><strong>{admin.name}</strong></span>
        </header>
        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
