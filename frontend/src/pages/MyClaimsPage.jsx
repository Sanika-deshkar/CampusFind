import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api.js";
import { formatDate, getApiErrorMessage, getDisplayName } from "../lib/constants.js";
import { ClipboardIcon, MapPinIcon, RefreshIcon } from "../components/Icons.jsx";
import { Alert, EmptyState, LoadingState, StatusBadge } from "../components/UI.jsx";

const MyClaimsPage = () => {
  const [claims, setClaims] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchClaims = () => {
    setIsLoading(true);
    setError("");
    return api.get("/claims/mine")
      .then((body) => setClaims(body.claims || []))
      .catch((requestError) => setError(getApiErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    let isCurrent = true;
    api.get("/claims/mine")
      .then((body) => {
        if (isCurrent) setClaims(body.claims || []);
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

  const counts = useMemo(() => ({
    all: claims.length,
    pending: claims.filter((c) => c.status === "pending").length,
    approved: claims.filter((c) => c.status === "approved").length,
    rejected: claims.filter((c) => c.status === "rejected").length
  }), [claims]);

  const visibleClaims = useMemo(
    () => (statusFilter === "all" ? claims : claims.filter((c) => c.status === statusFilter)),
    [claims, statusFilter]
  );

  return (
    <div className="page-section">
      <section className="page-header">
        <div>
          <p className="eyebrow">Private Claim History</p>
          <h1>My claims</h1>
          <p className="page-subtitle">Only you and the admin team can view your ownership proof messages.</p>
        </div>
        <button className="btn btn-secondary" disabled={isLoading} onClick={fetchClaims} type="button">
          <RefreshIcon size={16} />
          Refresh
        </button>
      </section>

      {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

      {claims.length > 0 && (
        <>
          <section className="stats-grid stats-grid-3" aria-label="Claim status summary">
            <div className="stat-card">
              <span className="stat-label">Pending</span>
              <strong className="stat-value stat-value-warning">{counts.pending}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Approved</span>
              <strong className="stat-value stat-value-primary">{counts.approved}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Rejected</span>
              <strong className="stat-value stat-value-danger">{counts.rejected}</strong>
            </div>
          </section>

          <div className="tabs" role="group" aria-label="Filter claims by status">
            {[
              { value: "all", label: `All (${counts.all})` },
              { value: "pending", label: `Pending (${counts.pending})` },
              { value: "approved", label: `Approved (${counts.approved})` },
              { value: "rejected", label: `Rejected (${counts.rejected})` }
            ].map((tab) => (
              <button
                aria-pressed={statusFilter === tab.value}
                className={statusFilter === tab.value ? "tab-btn active" : "tab-btn"}
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </>
      )}

      {isLoading ? (
        <LoadingState label="Loading your claims…" />
      ) : visibleClaims.length > 0 ? (
        <div className="claim-list">
          {visibleClaims.map((claim) => (
            <article className="panel claim-card" key={claim._id}>
              <div className="claim-card-header">
                <div>
                  <div className="badge-group">
                    {claim.item && <StatusBadge status={claim.item.type} />}
                    {claim.item && <StatusBadge status={claim.item.status} />}
                    {claim.item?.category && <span className="item-category">{claim.item.category}</span>}
                  </div>
                  <h3>
                    {claim.item ? (
                      <Link className="table-primary-cell" to={`/items/${claim.item._id}`}>
                        {claim.item.title}
                      </Link>
                    ) : (
                      "Item no longer available"
                    )}
                  </h3>
                </div>
                <StatusBadge status={claim.status} />
              </div>

              {claim.status === "approved" && (
                <div className="pickup-details-box">
                  <p className="proof-label">Pickup details</p>
                  <p className="proof-text">
                    {claim.adminNote ||
                      "Claim approved! Please visit the campus Lost & Found Desk with your Student ID to collect this item."}
                  </p>
                  {claim.reviewedBy && (
                    <div className="pickup-contact-row">
                      <span>
                        <strong>Contact:</strong> {getDisplayName(claim.reviewedBy)}
                        {claim.reviewedBy.email && (
                          <>
                            {" "}
                            (
                            <a className="text-link" href={`mailto:${claim.reviewedBy.email}`}>
                              {claim.reviewedBy.email}
                            </a>
                            )
                          </>
                        )}
                      </span>
                      {claim.reviewedAt && (
                        <span className="subtle-copy">Approved {formatDate(claim.reviewedAt)}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
              {claim.status === "rejected" && (
                <Alert variant="error">
                  {claim.adminNote
                    ? `Claim not approved: ${claim.adminNote}`
                    : "This claim was not approved. Contact the campus office if you believe this was a mistake."}
                </Alert>
              )}

              <div className="proof-box">
                <p className="proof-label">Your private proof message</p>
                <p className="proof-text">{claim.message}</p>
              </div>

              <div className="claim-meta-row" style={{ justifyContent: "space-between" }}>
                <div className="claim-meta-row">
                  {claim.item?.location && (
                    <span className="meta-item">
                      <MapPinIcon size={14} />
                      <span>{claim.item.location}</span>
                    </span>
                  )}
                  <span>Submitted {formatDate(claim.createdAt)}</span>
                </div>
                {claim.item && (
                  <Link className="text-link" to={`/items/${claim.item._id}`}>View item →</Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ClipboardIcon}
          title={statusFilter === "all" ? "No claims submitted yet" : `No ${statusFilter} claims`}
          description={
            statusFilter === "all"
              ? "When you recognize a found item on the campus board, submit a private claim from its detail page."
              : "Switch tabs to see claims with another status."
          }
          action={
            statusFilter === "all" ? (
              <Link className="btn btn-primary" to="/items?type=found&status=open">
                Browse claimable items
              </Link>
            ) : (
              <button className="btn btn-secondary" onClick={() => setStatusFilter("all")} type="button">
                Show all claims
              </button>
            )
          }
        />
      )}
    </div>
  );
};

export default MyClaimsPage;
