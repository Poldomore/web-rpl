import { requireAdmin } from '@/lib/auth';
import PackageForm from '../PackageForm';

export default async function PaketBaru() {
  await requireAdmin();
  return (
    <div className="stack" style={{ gap: 24 }}>
      <h1 className="admin-title">Tambah paket</h1>
      <PackageForm />
    </div>
  );
}
