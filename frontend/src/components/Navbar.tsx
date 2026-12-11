import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`;

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
      <span className="grid h-8 w-8 rotate-[-8deg] place-items-center rounded-lg bg-flame text-white">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3z" /><path d="M14 6v12" strokeDasharray="2 2" /></svg>
      </span>
      ticketly
    </span>
  );
}

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <NavLink to="/" aria-label="Ticketly home"><Logo /></NavLink>
        <div className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:ml-6 sm:w-auto">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
          {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm leading-tight font-semibold">{user?.name}</p>
            <p className="text-[11px] tracking-wider text-ink-soft uppercase">{user?.role}</p>
          </div>
          <button
            type="button"
            className="btn-ghost px-4 py-1.5"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}
