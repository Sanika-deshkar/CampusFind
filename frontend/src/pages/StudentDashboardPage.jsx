import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDate, getApiErrorMessage, getDisplayName } from "../lib/constants.js";
import { BoxIcon, ClipboardIcon, PlusIcon, SearchIcon } from "../components/Icons.jsx";
import { Alert, EmptyState, LoadingState, StatusBadge } from "../components/UI.jsx";

const StudentDashboardPage = () => {
  const { user } = useAuth();
  const [myItems, setMyItems] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError("");

    Promise.all([
      api.get("/items/mine"),
      api.get("/claims/mine"),
      api.get("/items?limit=4&page=1")
    ])
      .then(([mineRes, claimsRes, recentRes]) => {
        if (!isCurrent) return;
        setMyItems(mineRes.items || []);
        setMyClaims(claimsRes.claims || []);
        setRecentItems(recentRes.items || []);
      })
      .catch((requestError) => {
        if (isCurrent) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const openReports = myItems.filter((item) => item.status === "open").length;
  const pendingClaims = myClaims.filter((claim) => claim.status === "pending").length;
  const approvedClaims = myClaims.filter((claim) => claim.status === "approved").length;

  return (
    <div className="page-section">
      <section className="page-header">
        <div>
          <p className="eyebrow">Student Dashboard</p>
          <h1>Welcome, {getDisplayName(user)}</h1>
          <p className="page-subtitle">Manage your reports, track claims, and browse recent campus updates.</p>
        </div>
        <Link className="btn btn-primary" to="/report">
          <PlusIcon size={18} />
          Report an item
        </Link>
      </section>

      {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

      <section className="quick-actions" aria-label="Quick actions">
        <Link className="action-card" to="/report?type=lost">
          <span className="action-card-icon warning"><PlusIcon size={20} /></span>
          <div>
            <strong>Report lost item</strong>
            <span>Alert the campus board</span>
          </div>
        </Link>
        <Link className="action-card" to="/report?type=found">
          <span className="action-card-icon"><BoxIcon size={20} /></span>
          <div>
            <strong>Report found item</strong>
            <span>Help return a belonging</span>
          </div>
        </Link>
        <Link className="action-card" to="/items?type=found&status=open">
          <span className="action-card-icon"><SearchIcon size={20} /></span>
          <div>
            <strong>Find &amp; claim item</strong>
            <span>Browse open found items</span>
          </div>
        </Link>
      </section>

      {isLoading ? (
        <LoadingState label="Loading your dashboard…" />
      ) : (
        <>
          <section className="stats-grid" aria-label="Your summary">
            <div className="stat-card">
              <span className="stat-label">My reports</span>
              <strong className="stat-value">{myItems.length}</strong>
              <span className="stat-hint">{openReports} currently open</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">My claims</span>
              <strong className="stat-value">{myClaims.length}</strong>
              <span className="stat-hint">Total submitted</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Pending claims</span>
              <strong className="stat-value stat-value-warning">{pendingClaims}</strong>
              <span className="stat-hint">Awaiting admin review</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Approved claims</span>
              <strong className="stat-value stat-value-primary">{approvedClaims}</strong>
              <span className="stat-hint">Verified returns</span>
            </div>
          </section>

          <section className="dashboard-columns">
            <div className="panel">
              <div className="section-header" style={{ marginBottom: "16px" }}>
                <h2>My recent reports</h2>
                <Link className="text-link" to="/my-items">View all →</Link>
              </div>
              {myItems.length > 0 ? (
                <div className="compact-list">
                  {myItems.slice(0, 4).map((item) => (
                    <div className="compact-list-item" key={item._id}>
                      <div className="compact-item-main">
                        <Link className="compact-item-title" to={`/items/${item._id}`}>{item.title}</Link>
                        <span className="subtle-copy">{item.location} · {formatDate(item.createdAt)}</span>
                      </div>
                      <div className="badge-group">
                        <StatusBadge status={item.type} />
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={BoxIcon}
                  title="No reports yet"
                  description="Items you report as lost or found will show up here."
                  action={<Link className="btn btn-secondary btn-sm" to="/report">Post a report</Link>}
                />
              )}
            </div>

            <div className="panel">
              <div className="section-header" style={{ marginBottom: "16px" }}>
                <h2>My recent claims</h2>
                <Link className="text-link" to="/my-claims">View all →</Link>
              </div>
              {myClaims.length > 0 ? (
                <div className="compact-list">
                  {myClaims.slice(0, 4).map((claim) => (
                    <div className="compact-list-item" key={claim._id}>
                      <div className="compact-item-main">
                        {claim.item ? (
                          <Link className="compact-item-title" to={`/items/${claim.item._id}`}>
                            {claim.item.title}
                          </Link>
                        ) : (
                          <span className="compact-item-title">Item no longer available</span>
                        )}
                        <span className="subtle-copy">Submitted {formatDate(claim.createdAt)}</span>
                      </div>
                      <StatusBadge status={claim.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ClipboardIcon}
                  title="No claims yet"
                  description="Claims you submit for found items will appear here."
                  action={<Link className="btn btn-secondary btn-sm" to="/items?type=found">Browse found items</Link>}
                />
              )}
            </div>
          </section>

          <section className="panel">
            <div className="section-header" style={{ marginBottom: "16px" }}>
              <h2>Latest on the campus board</h2>
              <Link className="text-link" to="/items">Explore all →</Link>
            </div>
            {recentItems.length > 0 ? (
              <div className="compact-list">
                {recentItems.map((item) => (
                  <div className="compact-list-item" key={item._id}>
                    <div className="compact-item-main">
                      <Link className="compact-item-title" to={`/items/${item._id}`}>{item.title}</Link>
                      <span className="subtle-copy">
                        {item.category} · {item.location} · {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <div className="badge-group">
                      <StatusBadge status={item.type} />
                      <StatusBadge status={item.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-copy">No campus reports available right now.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default StudentDashboardPage;
