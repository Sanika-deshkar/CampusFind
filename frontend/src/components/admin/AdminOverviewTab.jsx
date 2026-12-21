import { Link } from "react-router";
import { formatDate, getDisplayName } from "../../lib/constants.js";
import { BoxIcon, ShieldIcon } from "../Icons.jsx";
import { EmptyState, StatusBadge } from "../UI.jsx";

const AdminOverviewTab = ({ items, stats, pendingClaimsList, onOpenTab, onSelectClaim }) => (
  <div id="admin-panel-overview" role="tabpanel" aria-labelledby="admin-tab-overview">
    <section className="stats-grid" aria-label="CampusFind statistics">
      <div className="stat-card">
        <span className="stat-label">Total items</span>
        <strong className="stat-value">{stats.totalItems}</strong>
        <span className="stat-hint">
          {stats.lostItems} lost · {stats.foundItems} found
        </span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Open items</span>
        <strong className="stat-value stat-value-info">{stats.openItems}</strong>
        <span className="stat-hint">{stats.resolvedItems} resolved</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Pending claims</span>
        <strong className="stat-value stat-value-warning">{stats.pendingClaims}</strong>
        <span className="stat-hint">Need review</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Claims decided</span>
        <strong className="stat-value stat-value-primary">
          {stats.approvedClaims + stats.rejectedClaims}
        </strong>
        <span className="stat-hint">
          {stats.approvedClaims} approved · {stats.rejectedClaims} rejected
        </span>
      </div>
    </section>

    <section className="dashboard-columns">
      <div className="panel">
        <div className="section-header mb-16">
          <h2>Pending claims</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onOpenTab("claims")} type="button">
            Open claim queue →
          </button>
        </div>
        {pendingClaimsList.length > 0 ? (
          <div className="compact-list">
            {pendingClaimsList.slice(0, 5).map((claim) => (
              <div className="compact-list-item" key={claim._id}>
                <div className="compact-item-main">
                  <span className="compact-item-title">
                    {claim.item?.title || "Item unavailable"}
                  </span>
                  <span className="subtle-copy">
                    {getDisplayName(claim.claimer)} ({claim.claimer?.email || "unknown"}) ·{" "}
                    {formatDate(claim.createdAt)}
                  </span>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSelectClaim(claim)}
                  type="button"
                >
                  Review
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            description="There are no pending claims waiting for review."
            icon={ShieldIcon}
            title="All caught up"
          />
        )}
      </div>

      <div className="panel">
        <div className="section-header mb-16">
          <h2>Recent reports</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onOpenTab("items")} type="button">
            Manage all →
          </button>
        </div>
        {items.length > 0 ? (
          <div className="compact-list">
            {items.slice(0, 5).map((item) => (
              <div className="compact-list-item" key={item._id}>
                <div className="compact-item-main">
                  <Link className="compact-item-title" to={`/items/${item._id}`}>
                    {item.title}
                  </Link>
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
          <EmptyState
            description="Campus item reports will appear here."
            icon={BoxIcon}
            title="No items reported"
          />
        )}
      </div>
    </section>
  </div>
);

export default AdminOverviewTab;
