import { Link } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

const Footer = () => {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span>CampusFind — Smart Campus Lost &amp; Found Management</span>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link to="/">Home</Link>
          <Link to="/items">Browse items</Link>
          {isAuthenticated ? (
            <>
              <Link to={dashboardPath}>{user?.role === "admin" ? "Admin" : "Dashboard"}</Link>
              <Link to="/report">Report item</Link>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
