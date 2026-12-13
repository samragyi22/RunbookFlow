import { NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';

const linkClass = ({ isActive }) => `navbar-link${isActive ? ' active' : ''}`;

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/runbooks" className="navbar-brand">
          RunbookFlow
        </NavLink>
        <nav className="navbar-links">
          <NavLink to="/runbooks" className={linkClass}>
            Runbooks
          </NavLink>
          <NavLink to="/runs" className={linkClass}>
            Run History
          </NavLink>
        </nav>
        <div className="navbar-user">
          <span>{user?.name}</span>
          <button type="button" className="btn btn--secondary btn--sm" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
