import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api.js";

const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });

const AdminDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [updatingId, setUpdatingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    api.get("/claims")
      .then((body) => {
        if (isCurrent) setClaims(body.claims);
      })
      .catch((requestError) => {
        if (isCurrent) setError(requestError.message);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const visibleClaims = useMemo(
    () => filter === "all" ? claims : claims.filter((claim) => claim.status === filter),
    [claims, filter]
  );

  const decideClaim = async (claim, status) => {
    setUpdatingId(claim._id);
    setError("");
    try {
      const body = await api.patch(`/claims/${claim._id}/status`, { status });
      setClaims((current) => current.map((entry) => entry._id === claim._id ? { ...entry, status: body.claim.status } : entry));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = claims.filter((claim) => claim.status === "pending").length;
  const approvedCount = claims.filter((claim) => claim.status === "approved").length;
  const rejectedCount = claims.filter((claim) => claim.status === "rejected").length;

  return (
    <main className="page-wrap admin-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Admin workspace</p>
          <h1>Claim review</h1>
          <p className="muted-copy">Review ownership details privately and update each claim.</p>
        </div>
      </section>
      <section className="admin-stats" aria-label="Claim totals">
        <div><span>Pending</span><strong>{pendingCount}</strong></div>
        <div><span>Approved</span><strong>{approvedCount}</strong></div>
        <div><span>Rejected</span><strong>{rejectedCount}</strong></div>
      </section>
      <div className="filter-row" aria-label="Filter claims by status">
        {["pending", "approved", "rejected", "all"].map((status) => (
          <button
            aria-pressed={filter === status}
            className={filter === status ? "filter-button selected" : "filter-button"}
            key={status}
            onClick={() => setFilter(status)}
            type="button"
          >
            {status === "all" ? "All claims" : status}
          </button>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {isLoading ? <p className="muted-copy" role="status">Loading claims…</p> : visibleClaims.length ? (
        <div className="claim-list">
          {visibleClaims.map((claim) => (
            <article className="panel admin-claim-card" key={claim._id}>
              <div className="admin-claim-heading">
                <div>
                  <p className="eyebrow">Claim for</p>
                  <h2>{claim.item?.title || "Item no longer available"}</h2>
                  <p className="muted-copy">{claim.item?.type} · {claim.item?.location}</p>
                </div>
                <span className={`status-pill status-${claim.status}`}>{claim.status}</span>
              </div>
              <div className="proof-message">
                <p className="proof-label">Private proof from {claim.claimer?.email || "unknown account"}</p>
                <p>{claim.message}</p>
              </div>
              <p className="claim-date">Submitted {formatDate(claim.createdAt)}</p>
              {claim.status === "pending" && (
                <div className="item-actions">
                  <button
                    className="primary-button"
                    disabled={updatingId === claim._id}
                    onClick={() => decideClaim(claim, "approved")}
                    type="button"
                  >
                    {updatingId === claim._id ? "Saving…" : "Approve claim"}
                  </button>
                  <button
                    className="danger-button"
                    disabled={updatingId === claim._id}
                    onClick={() => decideClaim(claim, "rejected")}
                    type="button"
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : <section className="empty-panel"><h2>No {filter === "all" ? "claims" : `${filter} claims`}</h2><p className="muted-copy">New claim submissions will appear here.</p></section>}
    </main>
  );
};

export default AdminDashboard;
