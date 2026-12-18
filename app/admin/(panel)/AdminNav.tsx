'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from '@/components/icons';

const LINKS: [string, string, IconName][] = [
  ['/admin', 'Dashboard', 'grid'],
  ['/admin/po', 'Purchase Order', 'clipboard'],
  ['/admin/paket', 'Kelola Paket', 'box'],
  ['/admin/pengaturan', 'Pengaturan', 'sliders'],
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" style={{ display: 'contents' }}>
      {LINKS.map(([href, label, icon]) => (
        <Link key={href} href={href} className="side-link" aria-current={(href === '/admin' ? path === href : path.startsWith(href)) ? 'page' : undefined}>
          <Icon name={icon} />{label}
        </Link>
      ))}
    </nav>
  );
}
