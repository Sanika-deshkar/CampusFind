import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { LoadingState } from "./UI.jsx";

const AccessDenied = () => (
  <main className="status-screen">
    <span className="status-code">403 Forbidden</span>
    <h1>Admin access required</h1>
    <p>You do not have permission to view this page. Sign in with an admin account or return to your dashboard.</p>
    <div className="button-group justify-center">
      <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
      <Link className="btn btn-secondary" to="/items">Browse items</Link>
    </div>
  </main>
);

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, isLoading, sessionError, retrySession, user, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="route-fallback">
        <LoadingState label="Checking your session…" />
      </div>
    );
  }

  if (!isAuthenticated && sessionError) {
    return (
      <main className="status-screen">
        <span className="status-code">Connection Issue</span>
        <h1>Unable to verify your session</h1>
        <p>{sessionError}</p>
        <div className="button-group justify-center">
          <button className="btn btn-primary" onClick={retrySession} type="button">
            Retry
          </button>
          <button className="btn btn-secondary" onClick={logout} type="button">
            Sign out
          </button>
        </div>
      </main>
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
