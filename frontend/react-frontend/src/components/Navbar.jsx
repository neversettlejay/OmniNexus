import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useState } from 'react';

export default function Navbar() {
  const { isAuthenticated, isManager, user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Brand */}
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">◈</span>
          <span className="text-gradient">OmniNexus</span>
        </Link>

        {/* Desktop links */}
        <div className="navbar-links">
          <Link to="/products" className="nav-link">Products</Link>
          {isAuthenticated && <Link to="/cart" className="nav-link">Cart</Link>}
          {isAuthenticated && <Link to="/account/orders" className="nav-link">My Orders</Link>}
          {isManager && (
            <div className="nav-dropdown">
              <span className="nav-link nav-link-admin">Admin ▾</span>
              <div className="dropdown-menu">
                <Link to="/admin/products"  className="dropdown-item">Products</Link>
                <Link to="/admin/orders"    className="dropdown-item">Orders</Link>
                <Link to="/admin/inventory" className="dropdown-item">Inventory</Link>
                <Link to="/admin/crm"       className="dropdown-item">CRM</Link>
              </div>
            </div>
          )}
        </div>

        {/* Auth */}
        <div className="navbar-auth">
          {isAuthenticated ? (
            <div className="nav-user">
              <span className="user-name">{user?.name}</span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link to="/login"    className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .navbar {
          position: sticky; top: 0; z-index: 100;
          background: hsla(224, 20%, 8%, 0.85);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid var(--border);
        }
        .navbar-inner {
          display: flex; align-items: center; justify-content: space-between;
          height: 68px;
        }
        .navbar-brand {
          display: flex; align-items: center; gap: var(--space-2);
          font-family: var(--font-display); font-size: 1.3rem; font-weight: 800;
        }
        .brand-icon { font-size: 1.5rem; color: var(--color-primary); }
        .navbar-links { display: flex; align-items: center; gap: var(--space-2); }
        .nav-link {
          padding: var(--space-2) var(--space-3);
          border-radius: var(--radius-sm);
          font-size: 0.9rem; font-weight: 500;
          color: var(--text-secondary);
          transition: all var(--transition-fast);
        }
        .nav-link:hover { background: var(--bg-hover); color: var(--text-primary); }
        .nav-link-admin { color: var(--color-primary-light); cursor: pointer; }
        .nav-dropdown { position: relative; }
        .dropdown-menu {
          display: none; position: absolute; top: calc(100% + 8px); left: 50%;
          transform: translateX(-50%);
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: var(--radius-md); padding: var(--space-2);
          min-width: 160px; box-shadow: var(--shadow-lg);
        }
        .nav-dropdown:hover .dropdown-menu { display: flex; flex-direction: column; gap: 2px; }
        .dropdown-item {
          padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm);
          font-size: 0.88rem; color: var(--text-secondary);
          transition: all var(--transition-fast);
        }
        .dropdown-item:hover { background: var(--bg-hover); color: var(--text-primary); }
        .navbar-auth { display: flex; align-items: center; }
        .nav-user { display: flex; align-items: center; gap: var(--space-3); }
        .user-name { font-size: 0.88rem; color: var(--text-secondary); font-weight: 500; }
      `}</style>
    </nav>
  );
}
