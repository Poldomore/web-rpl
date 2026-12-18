'use client';
import { useActionState } from 'react';
import { saveSettings } from '../../actions';

export default function SettingsForm({ values }: { values: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  return (
    <form action={action} className="card card-pad stack" style={{ maxWidth: 640 }}>
      <div className="field">
        <label htmlFor="wa">Nomor WhatsApp owner</label>
        <input className="input" id="wa" name="OWNER_WA_NUMBER" type="tel" required defaultValue={values.OWNER_WA_NUMBER} />
        <span className="hint">Pelanggan diarahkan ke nomor ini setelah membayar.</span>
      </div>
      <div className="field">
        <label htmlFor="ann">Teks announcement bar</label>
        <input className="input" id="ann" name="ANNOUNCEMENT_TEXT" maxLength={200} defaultValue={values.ANNOUNCEMENT_TEXT} />
        <span className="hint">Kosongkan untuk menyembunyikan.</span>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="lead">Minimal hari pemesanan (H+)</label>
          <input className="input" id="lead" name="MIN_LEAD_DAYS" type="number" min={0} max={30} required defaultValue={values.MIN_LEAD_DAYS} />
        </div>
        <div className="field">
          <label htmlFor="days">Durasi kontrak (hari)</label>
          <input className="input" id="days" name="CONTRACT_DAYS" type="number" min={1} max={90} required defaultValue={values.CONTRACT_DAYS} />
        </div>
      </div>
      {state?.error && <div className="alert" role="alert">{state.error}</div>}
      {state && !state.error && <div className="alert alert-info" role="status">Pengaturan tersimpan.</div>}
      <button className="btn btn-primary" style={{ alignSelf: 'start' }} disabled={pending}>{pending ? 'Menyimpan…' : 'Simpan'}</button>
    </form>
  );
}
