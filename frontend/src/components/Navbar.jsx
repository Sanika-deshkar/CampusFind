import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getDisplayName, getUserInitials } from "../lib/constants.js";
import { CloseIcon, CompassIcon, LogoutIcon, MenuIcon } from "./Icons.jsx";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdmin = user?.role === "admin";
  const dashboardPath = isAdmin ? "/admin" : "/dashboard";

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/", { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main navigation">
        <Link className="brand" to="/" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <CompassIcon size={20} />
          </span>
          <span>CampusFind</span>
        </Link>

        <div className="nav-links">
          <NavLink className="nav-link" to="/items">Browse items</NavLink>
          {isAuthenticated && (
            <>
              <NavLink className="nav-link" to={dashboardPath}>
                {isAdmin ? "Admin workspace" : "Dashboard"}
              </NavLink>
              <NavLink className="nav-link" to="/report">Report item</NavLink>
            </>
          )}
        </div>

        <div className="nav-account">
          {isAuthenticated ? (
            <>
              <Link className="nav-user-chip" to={dashboardPath} title={user.email}>
                <span className="user-avatar" aria-hidden="true">{getUserInitials(user)}</span>
                <span className="nav-user-name">{getDisplayName(user)}</span>
              </Link>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout} type="button">
                <LogoutIcon size={16} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink className="btn btn-ghost btn-sm" to="/login">Sign in</NavLink>
              <Link className="btn btn-primary btn-sm" to="/register">Create account</Link>
            </>
          )}
        </div>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="icon-button mobile-menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          type="button"
        >
          {menuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>
      </nav>

      <div className={menuOpen ? "mobile-drawer open" : "mobile-drawer"}>
        <NavLink className="nav-link" to="/items" onClick={closeMenu}>Browse items</NavLink>
        {isAuthenticated ? (
          <>
            <NavLink className="nav-link" to={dashboardPath} onClick={closeMenu}>
              {isAdmin ? "Admin workspace" : "Dashboard"}
            </NavLink>
            <NavLink className="nav-link" to="/report" onClick={closeMenu}>Report item</NavLink>
            {!isAdmin && (
              <>
                <NavLink className="nav-link" to="/my-items" onClick={closeMenu}>My reports</NavLink>
                <NavLink className="nav-link" to="/my-claims" onClick={closeMenu}>My claims</NavLink>
              </>
            )}
            <div className="mobile-drawer-divider" />
            <span className="subtle-copy" style={{ padding: "4px 12px" }}>
              Signed in as {getDisplayName(user)} ({user.email})
            </span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout} type="button">
              <LogoutIcon size={16} />
              Sign out
            </button>
          </>
        ) : (
          <>
            <div className="mobile-drawer-divider" />
            <Link className="btn btn-secondary btn-block" to="/login" onClick={closeMenu}>Sign in</Link>
            <Link className="btn btn-primary btn-block" to="/register" onClick={closeMenu}>Create account</Link>
          </>
        )}
      </div>
    </header>
  );
};

export default Navbar;
