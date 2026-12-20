import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { LoadingState } from "./UI.jsx";

const AccessDenied = () => (
  <main className="status-screen">
    <span className="status-code">403 Forbidden</span>
    <h1>Admin access required</h1>
    <p>You do not have permission to view this page. Sign in with an admin account or return to your dashboard.</p>
    <div className="button-group" style={{ justifyContent: "center" }}>
      <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
      <Link className="btn btn-secondary" to="/items">Browse items</Link>
    </div>
  </main>
);

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{ padding: "80px 16px" }}>
        <LoadingState label="Checking your session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && user.role !== "admin") {
    return <AccessDenied />;
  }

  return children || <Outlet />;
};

export default ProtectedRoute;
