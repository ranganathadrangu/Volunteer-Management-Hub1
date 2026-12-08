import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  CalendarHeart,
  ClipboardList,
  FileBadge2,
  LayoutDashboard,
  LogOut,
  Sprout,
  Terminal,
  UsersRound,
} from 'lucide-react';
import Avatar from './Avatar';
import { useAuth } from '../auth';

const ADMIN_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/opportunities', label: 'Opportunities', icon: CalendarHeart },
  { to: '/volunteers', label: 'Volunteers', icon: UsersRound },
  { to: '/assignments', label: 'Duties & hours', icon: ClipboardList },
  { to: '/reports', label: 'Reports', icon: FileBadge2 },
  { to: '/platform', label: 'API Hub', icon: Terminal },
];

const VOLUNTEER_NAV = [
  { to: '/', label: 'My dashboard', icon: LayoutDashboard, end: true },
  { to: '/opportunities', label: 'Opportunities', icon: CalendarHeart },
  { to: '/assignments', label: 'My duties', icon: ClipboardList },
  { to: '/platform', label: 'API Hub', icon: Terminal },
];

const shortLabel = (label) => {
  if (label === 'API Hub') return 'API';
  if (label === 'Duties & hours' || label === 'My duties') return 'Duties';
  if (label === 'My dashboard') return 'Home';
  return label;
};

export default function Layout() {
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const navItems = isAdmin ? ADMIN_NAV : VOLUNTEER_NAV;
  const current = navItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">
            <img src="/logo.png" alt="Kinetik Code logo" />
          </span>
          <span>
            <strong>Kinetik Code</strong>
            <small>Volunteer hub</small>
          </span>
        </NavLink>

        <nav className="side-nav" aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="side-impact">
          <span className="impact-icon">
            <Sprout size={20} />
          </span>
          <p>Small acts. Big impact.</p>
          <span>Every hour you coordinate helps a neighbor.</span>
        </div>

        <div className="side-user">
          <Avatar name={user?.name || 'Volunteer'} size="sm" />
          <span className="side-user-copy">
            <strong>{user?.name || 'Volunteer'}</strong>
            <small>{isAdmin ? 'Program coordinator' : user?.organization || 'Volunteer'}</small>
          </span>
          <button type="button" className="side-logout" title="Sign out" onClick={logout}>
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="mobile-bar">
          <NavLink to="/" className="brand brand-mobile">
            <span className="brand-mark">
              <img src="/logo.png" alt="Kinetik Code logo" />
            </span>
            <span>
              <strong>Kinetik Code</strong>
              <small>Volunteer hub</small>
            </span>
          </NavLink>
          <div className="mobile-title">{current?.label || 'Dashboard'}</div>
          <div className="mobile-user">
            <Avatar name={user?.name || 'Volunteer'} size="sm" />
            <button type="button" className="side-logout" title="Sign out" onClick={logout}>
              <LogOut size={15} />
            </button>
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `mobile-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={20} strokeWidth={2} />
            <span>{shortLabel(label)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
