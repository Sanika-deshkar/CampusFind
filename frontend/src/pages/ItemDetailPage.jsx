import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDate, getApiErrorMessage } from "../lib/constants.js";
import { ArrowLeftIcon, TrashIcon } from "../components/Icons.jsx";
import { Alert, ConfirmModal, LoadingState, StatusBadge } from "../components/UI.jsx";

const ItemDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [item, setItem] = useState(null);
  const [myClaim, setMyClaim] = useState(null);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reset all page state whenever the route :id changes or auth finishes restoring.
  useEffect(() => {
    if (isAuthLoading) return undefined;
    let isCurrent = true;
    setIsLoading(true);
    setLoadError("");
    setActionError("");
    setNotice("");
    setMessage("");

    api.get(`/items/${id}`)
      .then((body) => {
        if (!isCurrent) return;
        setItem(body.item);
        setMyClaim(body.myClaim || null);
      })
      .catch((requestError) => {
        if (isCurrent) setLoadError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [id, isAuthLoading, isAuthenticated]);

  // Smoothly scroll to the claim box when navigated via "Claim this item" (#claim).
  useEffect(() => {
    if (!isLoading && item && location.hash === "#claim") {
      const target = document.getElementById("claim");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [isLoading, item, location.hash]);

  const submitClaim = async (event) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setActionError("Please describe proof of ownership before submitting.");
      return;
    }

    setIsSubmitting(true);
    setActionError("");
    try {
      const body = await api.post("/claims", { itemId: item._id, message: trimmed });
      setMyClaim(body.claim);
      setNotice("Your private claim has been sent to the CampusFind admin team for review.");
      setMessage("");
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleStatus = async () => {
    if (!item) return;
    const nextStatus = item.status === "open" ? "resolved" : "open";
    setIsUpdatingStatus(true);
    setActionError("");
    try {
      const body = await api.patch(`/items/${item._id}/status`, { status: nextStatus });
      setItem(body.item);
      setNotice(`Item marked as ${nextStatus}.`);
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setIsDeleting(true);
    setActionError("");
    try {
      await api.delete(`/items/${item._id}`);
      setShowDeleteModal(false);
      navigate(user?.role === "admin" ? "/admin?tab=items" : "/my-items", {
        replace: true,
        state: { notice: `“${item.title}” was deleted.` }
      });
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError));
      setShowDeleteModal(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="narrow-container">
        <LoadingState label="Loading item details…" />
      </div>
    );
  }

  if (loadError && !item) {
    return (
      <div className="narrow-container page-section">
        <Alert variant="error">{loadError}</Alert>
        <Link className="back-link" to="/items">
          <ArrowLeftIcon size={16} />
          Back to campus items
        </Link>
      </div>
    );
  }

  if (!item) return null;

  const isOwner = isAuthenticated && user?.id === item.owner;
  const isAdmin = isAuthenticated && user?.role === "admin";
  const canClaim = item.type === "found" && item.status === "open" && !isOwner && !isAdmin;

  return (
    <div className="narrow-container page-section">
      <Link className="back-link" to="/items">
        <ArrowLeftIcon size={16} />
        Back to campus items
      </Link>

      {notice && <Alert variant="success" onDismiss={() => setNotice("")}>{notice}</Alert>}
      {actionError && <Alert variant="error" onDismiss={() => setActionError("")}>{actionError}</Alert>}

      <article className="panel panel-lg">
        <div className="item-card-topline">
          <div className="badge-group">
            <StatusBadge status={item.type} />
            <StatusBadge status={item.status} />
            <span className="badge">{item.category}</span>
          </div>
        </div>

        <h1 className="detail-title">{item.title}</h1>
        <p className="detail-description">
          {item.description || "No additional details were provided for this report."}
        </p>

        <dl className="detail-facts">
          <div>
            <dt>{item.type === "found" ? "Location found" : "Last seen at"}</dt>
            <dd>{item.location}</dd>
          </div>
          <div>
            <dt>Reported on</dt>
            <dd>{formatDate(item.createdAt)}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{item.category}</dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>{formatDate(item.updatedAt || item.createdAt)}</dd>
          </div>
        </dl>

        {/* Owner or Admin management actions */}
        {(isOwner || isAdmin) && (
          <section className="detail-section" id="claim">
            <Alert variant="info">
              {isOwner
                ? "You posted this report, so you cannot submit a claim on your own item. You can manage it in My reports or delete it below."
                : "Admin accounts review claims rather than submitting them. Sign in with a student account to submit a claim on this item."}
            </Alert>
            <div className="button-group">
              {isOwner && (
                <Link className="btn btn-secondary" to="/my-items">Manage in My reports</Link>
              )}
              {isAdmin && (
                <button
                  className="btn btn-secondary"
                  disabled={isUpdatingStatus}
                  onClick={toggleStatus}
                  type="button"
                >
                  {isUpdatingStatus
                    ? "Updating…"
                    : item.status === "open" ? "Mark as resolved" : "Reopen item"}
                </button>
              )}
              <button
                className="btn btn-danger"
                onClick={() => setShowDeleteModal(true)}
                type="button"
              >
                <TrashIcon size={16} />
                Delete report
              </button>
            </div>
          </section>
        )}

        {/* Item already resolved */}
        {item.status === "resolved" && !isOwner && !isAdmin && (
          <section className="detail-section">
            <Alert variant="success">
              This item has been marked as resolved and is no longer accepting new claims.
            </Alert>
          </section>
        )}

        {/* Lost item note (claims apply to open found items) */}
        {item.type === "lost" && item.status === "open" && !isOwner && !isAdmin && (
          <section className="detail-section">
            <Alert variant="info">
              This is a <strong>lost item</strong> report (someone is looking for it). Claims can
              only be submitted on open <strong>Found</strong> items. If you found this belonging,
              please post a Found report so the owner can claim it.
            </Alert>
            <div className="button-group">
              <Link
                className="btn btn-primary btn-sm"
                to={`/report?type=found&title=${encodeURIComponent(item.title)}&category=${encodeURIComponent(item.category)}`}
              >
                I found this — report it
              </Link>
              <Link className="btn btn-secondary btn-sm" to="/items?type=found&status=open">
                Browse claimable found items
              </Link>
            </div>
          </section>
        )}

        {/* Claim section for open found items */}
        {canClaim && (
          <section className="detail-section" id="claim">
            <h2>Claim this item</h2>
            {!isAuthenticated ? (
              <div className="claim-guest-box">
                <p className="muted-copy">
                  Think this belongs to you? Sign in with your student account to submit a private
                  ownership proof message to the CampusFind admin team.
                </p>
                <div className="button-group" style={{ marginTop: "12px" }}>
                  <Link className="btn btn-primary" to="/login" state={{ from: location }}>
                    Sign in to claim
                  </Link>
                  <Link className="btn btn-secondary" to="/register" state={{ from: location }}>
                    Create student account
                  </Link>
                </div>
              </div>
            ) : myClaim ? (
              <div className="proof-box">
                <div className="claim-card-header" style={{ marginBottom: "8px" }}>
                  <p className="proof-label" style={{ marginBottom: 0 }}>Your submitted claim</p>
                  <StatusBadge status={myClaim.status} />
                </div>
                <p className="proof-text">{myClaim.message}</p>
                <div className="claim-meta-row" style={{ marginTop: "10px" }}>
                  <span>Sent {formatDate(myClaim.createdAt)}</span>
                  <Link className="text-link" to="/my-claims">View in My claims →</Link>
                </div>
              </div>
            ) : (
              <form className="form-stack" onSubmit={submitClaim} noValidate>
                <p className="muted-copy">
                  Share specific details only the owner would know (brand, serial number, wallpaper,
                  unique marks, or contents). Your proof stays private between you and the admin team.
                </p>
                <label className="field-label">
                  <span className="field-label-row">
                    <span>Proof of ownership *</span>
                    <span className="char-count">{message.length}/1000</span>
                  </span>
                  <textarea
                    maxLength={1000}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Example: Blue sticker on the back, small scratch near the charging port, serial ending in 482…"
                    required
                    rows={4}
                    value={message}
                  />
                </label>
                <div>
                  <button className="btn btn-primary" disabled={isSubmitting} type="submit">
                    {isSubmitting ? "Submitting claim…" : "Submit private claim"}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </article>

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete this report?"
        message={`This will permanently remove “${item.title}” and any associated claims. This action cannot be undone.`}
        confirmLabel="Delete report"
        isBusy={isDeleting}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default ItemDetailPage;
