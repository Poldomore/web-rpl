'use client';
import { useActionState } from 'react';
import { login } from '../actions';
import { Icon } from '@/components/icons';

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--green)' }}>
      <form action={action} className="card card-pad stack" style={{ width: 'min(100%, 400px)' }}>
        <div className="logo" style={{ fontFamily: 'var(--font-sans)' }}><Icon name="cloche" size={26} />Masakin</div>
        <div>
          <h1 style={{ fontSize: '1.4rem' }}>Ruang dapur</h1>
          <p className="muted small" style={{ margin: '4px 0 0' }}>Masuk untuk mengelola paket dan purchase order.</p>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {state?.error && <div className="alert" role="alert">{state.error}</div>}
        <button className="btn btn-primary btn-block" disabled={pending}>{pending ? 'Masuk…' : 'Masuk'}</button>
      </form>
    </main>
  );
}
