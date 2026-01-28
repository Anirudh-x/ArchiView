import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  FiHome,
  FiPenTool,
  FiFolder,
  FiSettings,
  FiInfo,
  FiMoon,
  FiSun,
  FiLogOut
} from 'react-icons/fi';
import { BsBuilding } from 'react-icons/bs';
import './Navbar.css';

export default function Navbar() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <nav className="navbar">
      <Link to="/home" className="navbar-brand">
        <div className="navbar-logo"><BsBuilding /></div>
        ArchiView
      </Link>

      <div className="navbar-nav">
        <Link to="/home" className={`nav-link ${isActive('/home') ? 'active' : ''}`}>
          <span className="nav-icon"><FiHome /></span>
          <span>Home</span>
        </Link>
        <Link to="/playground" className={`nav-link ${isActive('/playground') ? 'active' : ''}`}>
          <span className="nav-icon"><FiPenTool /></span>
          <span>Playground</span>
        </Link>
        <Link to="/history" className={`nav-link ${isActive('/history') ? 'active' : ''}`}>
          <span className="nav-icon"><FiFolder /></span>
          <span>History</span>
        </Link>
        <Link to="/settings" className={`nav-link ${isActive('/settings') ? 'active' : ''}`}>
          <span className="nav-icon"><FiSettings /></span>
          <span>Settings</span>
        </Link>
        <Link to="/about" className={`nav-link ${isActive('/about') ? 'active' : ''}`}>
          <span className="nav-icon"><FiInfo /></span>
          <span>About</span>
        </Link>
      </div>

      <div className="navbar-actions">
        <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
          {theme === 'light' ? <FiMoon /> : <FiSun />}
        </button>

        <div className="user-menu" ref={dropdownRef}>
          <button
            className="user-avatar"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            title={user?.username || 'User'}
          >
            {user ? getInitials(user.username) : '?'}
          </button>

          <div className={`user-dropdown ${dropdownOpen ? 'open' : ''}`}>
            {user && (
              <>
                <div className="dropdown-header">
                  <span className="username">{user.username}</span>
                  <span className="email">{user.email}</span>
                </div>
                <Link
                  to="/settings"
                  className="dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <span><FiSettings /></span>
                  Settings
                </Link>
                <Link
                  to="/history"
                  className="dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <span><FiFolder /></span>
                  My Projects
                </Link>
                <div className="dropdown-divider" />
                <button className="dropdown-item danger" onClick={handleLogout}>
                  <span><FiLogOut /></span>
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
