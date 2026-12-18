import { getSetting } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import SettingsForm from './SettingsForm';

export default async function Pengaturan() {
  await requireAdmin();
  const values = {
    OWNER_WA_NUMBER: getSetting('OWNER_WA_NUMBER'),
    ANNOUNCEMENT_TEXT: getSetting('ANNOUNCEMENT_TEXT'),
    MIN_LEAD_DAYS: getSetting('MIN_LEAD_DAYS'),
    CONTRACT_DAYS: getSetting('CONTRACT_DAYS'),
  };
  return (
    <div className="stack" style={{ gap: 24 }}>
      <h1 className="admin-title">Pengaturan</h1>
      <SettingsForm values={values} />
    </div>
  );
}
