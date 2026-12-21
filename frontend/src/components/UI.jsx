import { useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import { ITEM_CATEGORIES, formatDate } from "../lib/constants.js";
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckIcon,
  CloseIcon,
  InfoIcon,
  MapPinIcon
} from "./Icons.jsx";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const StatusBadge = ({ status, label }) => {
  const value = (status || "").toLowerCase();
  return <span className={`badge badge-${value}`}>{label || value || "unknown"}</span>;
};

export const Alert = ({ variant = "info", children, onDismiss }) => {
  const Icon =
    variant === "error" ? AlertCircleIcon : variant === "success" ? CheckIcon : InfoIcon;

  return (
    <div className={`alert alert-${variant}`} role={variant === "error" ? "alert" : "status"}>
      <Icon size={18} className="alert-icon" />
      <div className="alert-content">{children}</div>
      {onDismiss && (
        <button
          aria-label="Dismiss message"
          className="icon-button alert-close"
          onClick={onDismiss}
          type="button"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  );
};

export const LoadingState = ({ label = "Loading…" }) => (
  <div className="loading-state" role="status" aria-live="polite">
    <span className="spinner" aria-hidden="true" />
    <span>{label}</span>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <section className="empty-state">
    {Icon && (
      <div className="empty-state-icon" aria-hidden="true">
        <Icon size={24} />
      </div>
    )}
    <h2>{title}</h2>
    {description && <p className="muted-copy">{description}</p>}
    {action && <div className="empty-state-action">{action}</div>}
  </section>
);

export const Modal = ({ isOpen, title, description, onClose, children, size = "md" }) => {
  const titleId = useId();
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the dialog when it opens.
    const focusTimer = window.requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = dialog.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) focusables[0].focus();
      else dialog.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className={`modal-dialog modal-${size}`}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p className="muted-copy modal-description">{description}</p>}
          </div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button">
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmModal = ({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isBusy = false,
  onConfirm,
  onCancel
}) => (
  <Modal isOpen={isOpen} onClose={isBusy ? () => {} : onCancel} size="sm" title={title}>
    <p className="modal-confirm-copy">{message}</p>
    <div className="modal-footer">
      <button className="btn btn-secondary" disabled={isBusy} onClick={onCancel} type="button">
        {cancelLabel}
      </button>
      <button
        className={`btn ${variant === "danger" ? "btn-danger-solid" : "btn-primary"}`}
        disabled={isBusy}
        onClick={onConfirm}
        type="button"
      >
        {isBusy ? "Please wait…" : confirmLabel}
      </button>
    </div>
  </Modal>
);

export const Pagination = ({ page, totalPages, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        className="btn btn-secondary btn-sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        type="button"
      >
        Previous
      </button>
      <div className="pagination-pages">
        {pages.map((pageNumber) => (
          <button
            aria-current={pageNumber === page ? "page" : undefined}
            className={pageNumber === page ? "page-btn active" : "page-btn"}
            key={pageNumber}
            onClick={() => onPageChange(pageNumber)}
            type="button"
          >
            {pageNumber}
          </button>
        ))}
      </div>
      <button
        className="btn btn-secondary btn-sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        type="button"
      >
        Next
      </button>
    </nav>
  );
};

export const getOwnerId = (owner) => {
  if (!owner) return null;
  if (typeof owner === "object") return owner._id || owner.id || null;
  return owner;
};

export const ItemCard = ({ item, currentUser, footerAction }) => {
  const isOwner = Boolean(currentUser && currentUser.id === getOwnerId(item.owner));
  const isAdmin = currentUser?.role === "admin";
  const isClaimable = item.type === "found" && item.status === "open" && !isOwner && !isAdmin;

  const defaultFooter = isClaimable ? (
    <>
      <Link className="card-link" to={`/items/${item._id}`}>
        Details
      </Link>
      <Link className="btn btn-primary btn-sm" to={`/items/${item._id}#claim`}>
        Claim this item →
      </Link>
    </>
  ) : (
    <>
      {isOwner && item.status === "open" ? (
        <span className="subtle-copy">Your report</span>
      ) : (
        <span />
      )}
      <Link className="card-link" to={`/items/${item._id}`}>
        {isAdmin ? "Review / manage →" : "View details →"}
      </Link>
    </>
  );

  return (
    <article className="item-card">
      <div className="item-card-topline">
        <div className="badge-group">
          <StatusBadge status={item.type} />
          <StatusBadge status={item.status} />
        </div>
        <span className="item-category">{item.category}</span>
      </div>
      <h3 className="item-card-title">
        <Link to={`/items/${item._id}`}>{item.title}</Link>
      </h3>
      <p className="item-description">
        {item.description || "No additional description provided."}
      </p>
      <div className="item-meta">
        <span className="meta-item">
          <MapPinIcon size={14} />
          <span>{item.location}</span>
        </span>
        <span className="meta-item">
          <CalendarIcon size={14} />
          <span>{formatDate(item.createdAt)}</span>
        </span>
      </div>
      <div className="item-card-footer">{footerAction || defaultFooter}</div>
    </article>
  );
};

// Reusable form fields shared between Report Item, Student Edit Modal, and Admin Edit Modal.
export const ItemFormFields = ({ form, onChange, errors = {} }) => (
  <>
    <div className="field-group">
      <span className="field-label">Report type</span>
      <div className="segmented-control" role="radiogroup" aria-label="Report type">
        {[
          { value: "lost", label: "Lost item", hint: "I misplaced this" },
          { value: "found", label: "Found item", hint: "I found this on campus" }
        ].map((option) => (
          <label
            className={form.type === option.value ? "segment-option selected" : "segment-option"}
            key={option.value}
          >
            <input
              checked={form.type === option.value}
              name="type"
              onChange={onChange}
              type="radio"
              value={option.value}
            />
            <strong>{option.label}</strong>
            <span>{option.hint}</span>
          </label>
        ))}
      </div>
    </div>

    <div className="form-row">
      <label className="field-label">
        Item title *
        <input
          maxLength={120}
          name="title"
          onChange={onChange}
          placeholder="e.g., Black wireless headphones"
          required
          type="text"
          value={form.title}
        />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </label>

      <label className="field-label">
        Category *
        <select name="category" onChange={onChange} required value={form.category}>
          <option disabled value="">
            Select a category
          </option>
          {ITEM_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        {errors.category && <span className="field-error">{errors.category}</span>}
      </label>
    </div>

    <label className="field-label">
      {form.type === "found" ? "Location found *" : "Last seen location *"}
      <input
        maxLength={160}
        name="location"
        onChange={onChange}
        placeholder={
          form.type === "found" ? "e.g., Library entrance desk" : "e.g., Science building room 204"
        }
        required
        type="text"
        value={form.location}
      />
      {errors.location && <span className="field-error">{errors.location}</span>}
    </label>

    <label className="field-label">
      <span className="field-label-row">
        <span>
          Description <span className="optional-tag">(optional)</span>
        </span>
        <span className="char-count">{(form.description || "").length}/1500</span>
      </span>
      <textarea
        maxLength={1500}
        name="description"
        onChange={onChange}
        placeholder="Color, brand, stickers, or any details that help identify the item (avoid posting sensitive private proof)."
        rows={4}
        value={form.description}
      />
      {errors.description && <span className="field-error">{errors.description}</span>}
    </label>
  </>
);
