import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { api } from "../lib/api.js";
import { getApiErrorMessage } from "../lib/constants.js";
import { BoxIcon, EditIcon, PlusIcon, TrashIcon } from "../components/Icons.jsx";
import {
  Alert,
  ConfirmModal,
  EmptyState,
  ItemCard,
  ItemFormFields,
  LoadingState,
  Modal
} from "../components/UI.jsx";

const MyItemsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");

  // Edit modal state
  const [editingItem, setEditingItem] = useState(null);
  const [draft, setDraft] = useState(null);
  const [editError, setEditError] = useState("");
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirmation state
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Clear router location state notice after capturing it so refresh does not re-show it.
  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError("");

    api.get("/items/mine")
      .then((body) => {
        if (isCurrent) setItems(body.items || []);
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

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (typeFilter && item.type !== typeFilter) return false;
      if (statusFilter && item.status !== statusFilter) return false;
      return true;
    });
  }, [items, typeFilter, statusFilter]);

  const openEditModal = (item) => {
    setEditingItem(item);
    setDraft({
      type: item.type,
      title: item.title,
      category: item.category,
      location: item.location,
      description: item.description || ""
    });
    setEditError("");
    setEditFieldErrors({});
  };

  const closeEditModal = () => {
    if (isSaving) return;
    setEditingItem(null);
    setDraft(null);
    setEditError("");
    setEditFieldErrors({});
  };

  const handleDraftChange = (event) => {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    if (editFieldErrors[name]) {
      setEditFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!draft.title.trim()) nextErrors.title = "Item title is required.";
    if (!draft.category) nextErrors.category = "Please select a category.";
    if (!draft.location.trim()) nextErrors.location = "Location is required.";
    setEditFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    setEditError("");
    try {
      const payload = {
        type: draft.type,
        title: draft.title.trim(),
        category: draft.category,
        location: draft.location.trim(),
        description: draft.description.trim()
      };
      const body = await api.patch(`/items/${editingItem._id}`, payload);
      setItems((current) =>
        current.map((item) => (item._id === editingItem._id ? body.item : item))
      );
      setNotice(`Updated “${body.item.title}”.`);
      setEditingItem(null);
      setDraft(null);
    } catch (requestError) {
      setEditError(getApiErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    setError("");
    try {
      await api.delete(`/items/${itemToDelete._id}`);
      setItems((current) => current.filter((item) => item._id !== itemToDelete._id));
      setNotice(`Deleted “${itemToDelete.title}”.`);
      setItemToDelete(null);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setItemToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const hasFilters = Boolean(typeFilter || statusFilter);

  return (
    <div className="page-section">
      <section className="page-header">
        <div>
          <p className="eyebrow">Your Contributions</p>
          <h1>My reports</h1>
          <p className="page-subtitle">View, edit, or remove lost and found reports you have posted.</p>
        </div>
        <Link className="btn btn-primary" to="/report">
          <PlusIcon size={18} />
          Report another item
        </Link>
      </section>

      {notice && <Alert variant="success" onDismiss={() => setNotice("")}>{notice}</Alert>}
      {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

      {items.length > 0 && (
        <div className="toolbar">
          <div className="toolbar-row" style={{ justifyContent: "space-between" }}>
            <div className="tabs" role="group" aria-label="Filter by type">
              {[
                { value: "", label: "All" },
                { value: "lost", label: "Lost" },
                { value: "found", label: "Found" }
              ].map((option) => (
                <button
                  aria-pressed={typeFilter === option.value}
                  className={typeFilter === option.value ? "tab-btn active" : "tab-btn"}
                  key={option.value || "all"}
                  onClick={() => setTypeFilter(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="toolbar-row">
              <select
                aria-label="Filter by status"
                className="filter-select"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="">All statuses</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
              </select>
              {hasFilters && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setTypeFilter("");
                    setStatusFilter("");
                  }}
                  type="button"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading your reports…" />
      ) : visibleItems.length > 0 ? (
        <div className="item-grid">
          {visibleItems.map((item) => (
            <ItemCard
              item={item}
              key={item._id}
              footerAction={
                <div className="button-group" style={{ width: "100%", justifyContent: "space-between" }}>
                  <Link className="card-link" to={`/items/${item._id}`}>Details</Link>
                  <div className="button-group" style={{ gap: "6px" }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEditModal(item)}
                      type="button"
                    >
                      <EditIcon size={14} />
                      Edit
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => setItemToDelete(item)}
                      type="button"
                    >
                      <TrashIcon size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BoxIcon}
          title={hasFilters ? "No reports match these filters" : "You haven’t posted any reports yet"}
          description={
            hasFilters
              ? "Try clearing your filters to view all of your reports."
              : "Report a lost or found item to share it with your campus community."
          }
          action={
            hasFilters ? (
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setTypeFilter("");
                  setStatusFilter("");
                }}
                type="button"
              >
                Reset filters
              </button>
            ) : (
              <Link className="btn btn-primary" to="/report">Create your first report</Link>
            )
          }
        />
      )}

      <Modal
        isOpen={Boolean(editingItem && draft)}
        title="Edit item report"
        description={editingItem?.status === "resolved" ? "Note: This item is currently marked as resolved." : undefined}
        onClose={closeEditModal}
      >
        {draft && (
          <form className="form-stack" onSubmit={handleSave} noValidate>
            {editError && <Alert variant="error" onDismiss={() => setEditError("")}>{editError}</Alert>}
            <ItemFormFields form={draft} onChange={handleDraftChange} errors={editFieldErrors} />
            <div className="modal-footer">
              <button className="btn btn-secondary" disabled={isSaving} onClick={closeEditModal} type="button">
                Cancel
              </button>
              <button className="btn btn-primary" disabled={isSaving} type="submit">
                {isSaving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(itemToDelete)}
        title="Delete report?"
        message={`Are you sure you want to delete “${itemToDelete?.title}”? Any claims linked to this report will also be removed.`}
        confirmLabel="Delete report"
        isBusy={isDeleting}
        onCancel={() => setItemToDelete(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};

export default MyItemsPage;
