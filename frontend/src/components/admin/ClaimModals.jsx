import { Link } from "react-router";
import { formatDate, getDisplayName } from "../../lib/constants.js";
import { Modal, StatusBadge } from "../UI.jsx";

export const ClaimDetailModal = ({ claim, onClose, onOpenDecision }) => (
  <Modal
    description={claim ? `Submitted ${formatDate(claim.createdAt)}` : undefined}
    isOpen={Boolean(claim)}
    onClose={onClose}
    title="Claim details"
  >
    {claim && (
      <div className="form-stack">
        <div className="claim-card-header">
          <div>
            <p className="subtle-copy">Item</p>
            <h3>
              {claim.item ? (
                <Link className="text-link" to={`/items/${claim.item._id}`}>
                  {claim.item.title}
                </Link>
              ) : (
                "Item no longer available"
              )}
            </h3>
            {claim.item && (
              <p className="subtle-copy">
                {claim.item.category} · {claim.item.location} · Status: {claim.item.status}
              </p>
            )}
          </div>
          <StatusBadge status={claim.status} />
        </div>

        <div>
          <p className="subtle-copy">Claimant</p>
          <strong>{getDisplayName(claim.claimer)}</strong>
          <p className="subtle-copy">{claim.claimer?.email || "Unknown account"}</p>
        </div>

        <div className="proof-box">
          <p className="proof-label">Private ownership proof</p>
          <p className="proof-text">{claim.message}</p>
        </div>

        {claim.status !== "pending" && (claim.adminNote || claim.reviewedBy) && (
          <div className="pickup-details-box">
            <p className="proof-label">
              {claim.status === "approved" ? "Pickup details shared with claimant" : "Decision note"}
            </p>
            {claim.adminNote && <p className="proof-text mb-6">{claim.adminNote}</p>}
            {claim.reviewedBy && (
              <p className="subtle-copy">
                Reviewed by {getDisplayName(claim.reviewedBy)} ({claim.reviewedBy.email})
                {claim.reviewedAt ? ` · ${formatDate(claim.reviewedAt)}` : ""}
              </p>
            )}
          </div>
        )}

        {claim.status === "pending" && (
          <div className="modal-footer mt-6">
            <button
              className="btn btn-danger"
              onClick={() => onOpenDecision(claim, "rejected")}
              type="button"
            >
              Reject claim
            </button>
            <button
              className="btn btn-primary"
              disabled={!claim.item || claim.item.status !== "open"}
              onClick={() => onOpenDecision(claim, "approved")}
              type="button"
            >
              Approve claim
            </button>
          </div>
        )}
      </div>
    )}
  </Modal>
);

export const ClaimDecisionModal = ({
  decision,
  adminNote,
  isBusy,
  onNoteChange,
  onClose,
  onSubmit
}) => (
  <Modal
    isOpen={Boolean(decision)}
    onClose={() => {
      if (!isBusy) onClose();
    }}
    size="sm"
    title={
      decision?.status === "approved" ? "Approve claim & send pickup details" : "Reject this claim?"
    }
  >
    {decision && (
      <form className="form-stack" onSubmit={onSubmit}>
        <p className="modal-confirm-copy">
          {decision.status === "approved"
            ? `Approving ${getDisplayName(decision.claim?.claimer)}'s claim marks “${decision.claim?.item?.title}” as resolved and auto-rejects competing pending claims. Your admin name and email will be shared privately with the claimant for pickup.`
            : "Rejecting this claim cannot be undone. The claimant will see “Rejected” in their claim history."}
        </p>

        <label className="field-label">
          <span className="field-label-row">
            <span>
              {decision.status === "approved"
                ? "Pickup instructions (optional)"
                : "Reason for rejection (optional)"}
            </span>
            <span className="char-count">{adminNote.length}/500</span>
          </span>
          <textarea
            maxLength={500}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder={
              decision.status === "approved"
                ? "e.g., Main Security Desk, Room 102 (Mon–Fri, 10 AM–4 PM). Please bring your Student ID."
                : "e.g., The ownership details provided did not match the item."
            }
            rows={3}
            value={adminNote}
          />
        </label>

        <div className="modal-footer mt-6">
          <button className="btn btn-secondary" disabled={isBusy} onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={`btn ${decision.status === "approved" ? "btn-primary" : "btn-danger-solid"}`}
            disabled={isBusy}
            type="submit"
          >
            {isBusy
              ? "Please wait…"
              : decision.status === "approved"
                ? "Approve claim"
                : "Reject claim"}
          </button>
        </div>
      </form>
    )}
  </Modal>
);
