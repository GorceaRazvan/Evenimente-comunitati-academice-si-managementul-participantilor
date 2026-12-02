import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">UniMeet</NavLink>
        <nav className="nav">
          <NavLink to="/">Evenimente</NavLink>
          {user && <NavLink to="/my-activity">Activitatea mea</NavLink>}
          {user?.role === 'organizer' && <NavLink to="/organizer">Organizator</NavLink>}
        </nav>
        <div className="topbar-right">
          {user ? (
            <>
              <span className="user">{user.name}</span>
              <button
                className="button ghost small"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Ieșire
              </button>
            </>
          ) : (
            <NavLink className="button small" to="/login">Autentificare</NavLink>
          )}
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
