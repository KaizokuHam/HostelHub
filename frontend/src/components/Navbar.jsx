import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import GlobalSearch from './GlobalSearch';
import NotificationsDropdown from './NotificationsDropdown';

export default function Navbar({ onMenuToggle }) {
  const { admin } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="navbar">
      <div className="navbar-left" style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        <button className="mobile-menu-btn" onClick={onMenuToggle} aria-label="Toggle menu">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <GlobalSearch />
      </div>

      <div className="navbar-right">
        <NotificationsDropdown />
        <button className="theme-toggle-btn" onClick={toggleTheme} title="Toggle theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        <span className="navbar-date">{today}</span>
        <div className="navbar-admin">
          <div className="navbar-avatar">
            {admin?.username?.charAt(0).toUpperCase() || 'A'}
          </div>
          <span>{admin?.username || 'Admin'}</span>
        </div>
      </div>
    </header>
  );
}
