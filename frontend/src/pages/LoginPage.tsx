import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { Notice } from '../components';
import { errorMessage } from '../format';
import type { Role } from '../types';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('user');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = (location.state as { from?: string } | null)?.from ?? '/';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password, role);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-panel">
        <p className="eyebrow">Cont UniMeet</p>
        <h1>{mode === 'login' ? 'Bine ai revenit' : 'Creează-ți contul'}</h1>
        <div className="tabs">
          <button
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
            type="button"
          >
            Autentificare
          </button>
          <button
            className={mode === 'register' ? 'active' : ''}
            onClick={() => setMode('register')}
            type="button"
          >
            Înregistrare
          </button>
        </div>
        {error && <Notice kind="error">{error}</Notice>}
        <form className="form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label>
                Nume complet
                <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
              </label>
              <label>
                Rol
                <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                  <option value="user">Participant / Speaker</option>
                  <option value="organizer">Organizator</option>
                </select>
              </label>
            </>
          )}
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Parolă
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 8 : 1}
            />
          </label>
          <button className="button button-wide" disabled={busy} type="submit">
            {busy ? 'Se procesează...' : mode === 'login' ? 'Autentificare' : 'Creează cont'}
          </button>
        </form>
        <p className="muted small">
          Conturi demo: organizer@unimeet.ro / student@unimeet.ro / speaker@unimeet.ro,
          parola <strong>Demo1234!</strong>
        </p>
      </div>
    </section>
  );
}
