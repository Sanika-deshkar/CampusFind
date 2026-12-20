import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getDisplayName, getUserInitials } from "../lib/constants.js";
import {
  BoxIcon,
  ClipboardIcon,
  CloseIcon,
  CompassIcon,
  GridIcon,
  HomeIcon,
  LogoutIcon,
  MenuIcon,
  PlusIcon,
  ShieldIcon
} from "./Icons.jsx";

const WorkspaceLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isAdmin = user?.role === "admin";
  const adminTab = new URLSearchParams(location.search).get("tab") || "overview";

  const closeDrawer = () => setDrawerOpen(false);

  const handleLogout = () => {
    closeDrawer();
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="workspace-shell">
      {drawerOpen && (
        <div className="sidebar-backdrop" onClick={closeDrawer} role="presentation" />
      )}

      <aside className={drawerOpen ? "sidebar open" : "sidebar"} aria-label="Workspace navigation">
        <div className="sidebar-header">
          <Link className="brand" to="/" onClick={closeDrawer}>
            <span className="brand-mark" aria-hidden="true">
              <CompassIcon size={20} />
            </span>
            <span>CampusFind</span>
          </Link>
          <button
            aria-label="Close sidebar"
            className="icon-button sidebar-close"
            onClick={closeDrawer}
            type="button"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <p className="sidebar-role-tag">{isAdmin ? "Admin workspace" : "Student portal"}</p>

        <nav className="sidebar-nav">
          {isAdmin ? (
            <>
              <Link
                className={location.pathname === "/admin" && adminTab === "overview" ? "sidebar-link active" : "sidebar-link"}
                onClick={closeDrawer}
                to="/admin?tab=overview"
              >
                <GridIcon size={18} />
                <span>Overview</span>
              </Link>
              <Link
                className={location.pathname === "/admin" && adminTab === "items" ? "sidebar-link active" : "sidebar-link"}
                onClick={closeDrawer}
                to="/admin?tab=items"
              >
                <BoxIcon size={18} />
                <span>Manage items</span>
              </Link>
              <Link
                className={location.pathname === "/admin" && adminTab === "claims" ? "sidebar-link active" : "sidebar-link"}
                onClick={closeDrawer}
                to="/admin?tab=claims"
              >
                <ShieldIcon size={18} />
                <span>Review claims</span>
              </Link>
              <div className="sidebar-divider" />
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/report">
                <PlusIcon size={18} />
                <span>Post an item</span>
              </NavLink>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/my-items">
                <ClipboardIcon size={18} />
                <span>My reports</span>
              </NavLink>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/items">
                <HomeIcon size={18} />
                <span>Campus board</span>
              </NavLink>
            </>
          ) : (
            <>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/dashboard">
                <GridIcon size={18} />
                <span>Dashboard</span>
              </NavLink>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/items">
                <HomeIcon size={18} />
                <span>Browse items</span>
              </NavLink>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/report">
                <PlusIcon size={18} />
                <span>Report item</span>
              </NavLink>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/my-items">
                <BoxIcon size={18} />
                <span>My reports</span>
              </NavLink>
              <NavLink className="sidebar-link" onClick={closeDrawer} to="/my-claims">
                <ClipboardIcon size={18} />
                <span>My claims</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="user-avatar user-avatar-lg" aria-hidden="true">
              {getUserInitials(user)}
            </span>
            <div className="sidebar-user-meta">
              <span className="sidebar-user-name">{getDisplayName(user)}</span>
              <span className="sidebar-user-email" title={user?.email}>{user?.email}</span>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm btn-block" onClick={handleLogout} type="button">
            <LogoutIcon size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="workspace-content">
        <div className="workspace-topbar">
          <button
            aria-label="Open navigation menu"
            className="icon-button"
            onClick={() => setDrawerOpen(true)}
            type="button"
          >
            <MenuIcon size={22} />
          </button>
          <Link className="brand" to="/">
            <span className="brand-mark" aria-hidden="true">
              <CompassIcon size={18} />
            </span>
            <span>CampusFind</span>
          </Link>
          <span className="user-avatar" aria-hidden="true" title={getDisplayName(user)}>
            {getUserInitials(user)}
          </span>
        </div>

        <main className="workspace-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default WorkspaceLayout;
