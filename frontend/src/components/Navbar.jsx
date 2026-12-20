import { Link, NavLink } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main navigation">
        <Link className="brand" to="/" aria-label="CampusFind home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CampusFind</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/items">Browse items</NavLink>
          {isAuthenticated && <NavLink to="/my-items">My items</NavLink>}
          {isAuthenticated && <NavLink to="/my-claims">My claims</NavLink>}
          {isAuthenticated && user.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
        </div>
        <div className="nav-account">
          {isAuthenticated ? (
            <>
              <span className="nav-user">{user.email}</span>
              <button className="quiet-button" onClick={logout} type="button">Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <Link className="nav-join" to="/register">Join campus</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
