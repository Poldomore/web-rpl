'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { savePackage } from '../../actions';
import type { Package } from '@/lib/db';

export default function PackageForm({ pkg }: { pkg?: Package }) {
  const [state, action, pending] = useActionState(savePackage, undefined);
  const contents: string[] = pkg ? JSON.parse(pkg.contents) : [];
  return (
    <form action={action} className="card card-pad stack" style={{ maxWidth: 760 }}>
      {pkg && <input type="hidden" name="id" value={pkg.id} />}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="name">Nama paket *</label>
          <input className="input" id="name" name="name" required maxLength={80} defaultValue={pkg?.name} />
          {pkg && <span className="hint">URL: /paket/{pkg.slug}</span>}
        </div>
        <div className="field">
          <label htmlFor="category">Kategori *</label>
          <input className="input" id="category" name="category" required maxLength={40} placeholder="Ayam, Sapi, Ikan…" defaultValue={pkg?.category} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="description">Deskripsi</label>
        <textarea className="input" id="description" name="description" maxLength={600} defaultValue={pkg?.description} />
      </div>
      <div className="field">
        <label htmlFor="contents">Isi paket * <span className="muted">(satu per baris)</span></label>
        <textarea className="input" id="contents" name="contents" required rows={5} defaultValue={contents.join('\n')} />
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pricePerPortion">Harga per porsi (Rp) *</label>
          <input className="input" id="pricePerPortion" name="pricePerPortion" inputMode="numeric" required defaultValue={pkg?.pricePerPortion} />
        </div>
        <div className="field">
          <label htmlFor="contractPricePerPortion">Harga kontrak per porsi per hari (Rp)</label>
          <input className="input" id="contractPricePerPortion" name="contractPricePerPortion" inputMode="numeric" defaultValue={pkg?.contractPricePerPortion ?? ''} />
          <span className="hint">Kosongkan untuk memakai harga per porsi.</span>
        </div>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="image">Foto {pkg ? '' : '*'}</label>
          {pkg && <img src={pkg.imageUrl} alt="" className="thumb" style={{ width: 120, height: 90 }} />}
          <input className="input" id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!pkg} />
          <span className="hint">JPG/PNG/WebP, maks. 3 MB.</span>
        </div>
        <div className="field">
          <label htmlFor="sortOrder">Urutan tampil</label>
          <input className="input" id="sortOrder" name="sortOrder" type="number" defaultValue={pkg?.sortOrder ?? 0} />
        </div>
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 24 }}>
        <label className="row"><input type="checkbox" name="isActive" defaultChecked={pkg ? !!pkg.isActive : true} style={{ accentColor: 'var(--green)' }} /> Aktif (tampil di situs)</label>
        <label className="row"><input type="checkbox" name="isFeatured" defaultChecked={!!pkg?.isFeatured} style={{ accentColor: 'var(--green)' }} /> Tandai unggulan</label>
      </div>
      {state?.error && <div className="alert" role="alert">{state.error}</div>}
      <div className="row">
        <button className="btn btn-primary" disabled={pending}>{pending ? 'Menyimpan…' : 'Simpan paket'}</button>
        <Link href="/admin/paket" className="btn btn-quiet">Batal</Link>
      </div>
    </form>
  );
}
