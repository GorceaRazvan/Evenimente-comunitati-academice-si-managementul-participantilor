import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink to="/" className="brand">
          Uni<span>Meet</span>
        </NavLink>
        <span className="beta-badge" title="Versiune beta - funcționalități în dezvoltare">
          beta
        </span>
        <nav>
          <NavLink to="/">Evenimente</NavLink>
          {user && <NavLink to="/my-activity">Activitatea mea</NavLink>}
          {user?.role === 'organizer' && <NavLink to="/organizer">Panou organizator</NavLink>}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <span className="user-chip">
                {user.name} <small>({user.role === 'organizer' ? 'organizator' : 'utilizator'})</small>
              </span>
              <button
                className="button button-ghost"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Deconectare
              </button>
            </>
          ) : (
            <NavLink className="button" to="/login">
              Autentificare
            </NavLink>
          )}
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>UniMeet · Prototip beta · Tehnologii Web 2026</span>
      </footer>
    </div>
  );
}
