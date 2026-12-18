import { notFound } from 'next/navigation';
import { db, type Package } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { archivePackage, deletePackage } from '../../../actions';
import PackageForm from '../PackageForm';

export default async function EditPaket({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const pkg = db.prepare('SELECT * FROM Package WHERE id = ?').get((await params).id) as Package | undefined;
  if (!pkg) notFound();
  const used = !!db.prepare('SELECT 1 FROM PurchaseOrderItem WHERE packageId = ?').get(pkg.id);
  return (
    <div className="stack" style={{ gap: 24 }}>
      <h1 className="admin-title">Edit paket</h1>
      <PackageForm pkg={pkg} />
      <div className="card card-pad stack" style={{ maxWidth: 760 }}>
        <h2 style={{ fontSize: '1.05rem' }}>{pkg.archivedAt ? 'Paket diarsipkan' : 'Arsipkan paket'}</h2>
        <p className="muted small" style={{ margin: 0 }}>
          {pkg.archivedAt ? 'Paket ini tidak tampil di situs dan tidak bisa dipesan.' : 'Paket yang diarsipkan hilang dari situs, tapi tetap tercatat di PO lama.'}
        </p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <form action={archivePackage}>
            <input type="hidden" name="id" value={pkg.id} />
            <input type="hidden" name="archive" value={pkg.archivedAt ? '0' : '1'} />
            <button className="btn btn-secondary btn-sm">{pkg.archivedAt ? 'Pulihkan dari arsip' : 'Arsipkan'}</button>
          </form>
          {!used && (
            <form action={deletePackage}>
              <input type="hidden" name="id" value={pkg.id} />
              <button className="btn btn-danger btn-sm">Hapus permanen</button>
            </form>
          )}
        </div>
        {used && <p className="hint" style={{ margin: 0 }}>Paket ini sudah dipakai di PO, jadi hanya bisa diarsipkan.</p>}
      </div>
    </div>
  );
}
