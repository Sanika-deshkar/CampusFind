import { Link } from "react-router";
import { formatDate, getDisplayName } from "../../lib/constants.js";
import { SearchIcon, ShieldIcon } from "../Icons.jsx";
import { EmptyState, StatusBadge } from "../UI.jsx";

const AdminClaimsTab = ({
  claims,
  totalClaims,
  stats,
  search,
  statusFilter,
  onSearchChange,
  onStatusChange,
  onSelectClaim,
  onOpenDecision
}) => (
  <div id="admin-panel-claims" role="tabpanel" aria-labelledby="admin-tab-claims">
    <section className="toolbar" aria-label="Filter submitted claims">
      <div className="toolbar-row justify-between">
        <div className="tabs" role="group" aria-label="Claim status">
          {[
            { value: "pending", label: `Pending (${stats.pendingClaims})` },
            { value: "approved", label: `Approved (${stats.approvedClaims})` },
            { value: "rejected", label: `Rejected (${stats.rejectedClaims})` },
            { value: "all", label: `All (${totalClaims})` }
          ].map((opt) => (
            <button
              aria-pressed={statusFilter === opt.value}
              className={statusFilter === opt.value ? "tab-btn active" : "tab-btn"}
              key={opt.value}
              onClick={() => onStatusChange(opt.value)}
              type="button"
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="search-input-wrap search-wrap-sm">
          <SearchIcon size={16} className="search-icon" />
          <input
            aria-label="Search claims"
            className="search-input"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search item, claimant, or email…"
            type="search"
            value={search}
          />
        </div>
      </div>
    </section>

    {claims.length > 0 ? (
      <div className="panel panel-flush">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Claimant</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((claim) => {
                const canApprove = Boolean(
                  claim.status === "pending" && claim.item && claim.item.status === "open"
                );
                return (
                  <tr key={claim._id}>
                    <td>
                      {claim.item ? (
                        <Link className="table-primary-cell" to={`/items/${claim.item._id}`}>
                          {claim.item.title}
                        </Link>
                      ) : (
                        <span className="table-primary-cell">Item no longer available</span>
                      )}
                      <span className="table-subtext">
                        {claim.item
                          ? `${claim.item.location} · Item ${claim.item.status}`
                          : "Deleted report"}
                      </span>
                    </td>
                    <td>
                      <span className="table-primary-cell">{getDisplayName(claim.claimer)}</span>
                      <span className="table-subtext">
                        {claim.claimer?.email || "Unknown account"}
                      </span>
                    </td>
                    <td>{formatDate(claim.createdAt)}</td>
                    <td>
                      <StatusBadge status={claim.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectClaim(claim)}
                          type="button"
                        >
                          Details
                        </button>
                        {claim.status === "pending" && (
                          <>
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={!canApprove}
                              onClick={() => onOpenDecision(claim, "approved")}
                              title={canApprove ? "Approve claim" : "Item is not open"}
                              type="button"
                            >
                              Approve
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => onOpenDecision(claim, "rejected")}
                              type="button"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    ) : (
      <EmptyState
        description="Submitted student claims matching your filter will appear here."
        icon={ShieldIcon}
        title={`No ${statusFilter === "all" ? "" : `${statusFilter} `}claims`}
      />
    )}
  </div>
);

export default AdminClaimsTab;
