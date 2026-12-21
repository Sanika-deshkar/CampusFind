import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { api } from "../lib/api.js";
import { getApiErrorMessage } from "../lib/constants.js";
import { BoxIcon, EditIcon, PlusIcon, TrashIcon } from "../components/Icons.jsx";
import { Alert, ConfirmModal, EmptyState, ItemCard, LoadingState } from "../components/UI.jsx";
import EditItemModal from "../components/EditItemModal.jsx";

const MyItemsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [editingItem, setEditingItem] = useState(null);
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

  const handleSaved = (updatedItem) => {
    setItems((current) =>
      current.map((item) => (item._id === updatedItem._id ? updatedItem : item))
    );
    setNotice(`Updated “${updatedItem.title}”.`);
    setEditingItem(null);
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    setError("");
    try {
      await api.delete(`/items/${itemToDelete._id}`);
      setItems((current) => current.filter((item) => item._id !== itemToDelete._id));
      setNotice(`Deleted “${itemToDelete.title}”.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsDeleting(false);
      setItemToDelete(null);
    }
  };

  const hasFilters = Boolean(typeFilter || statusFilter);

  return (
    <div className="page-section">
      <section className="page-header">
        <div>
          <p className="eyebrow">Your Contributions</p>
          <h1>My reports</h1>
          <p className="page-subtitle">
            View, edit, or remove lost and found reports you have posted.
          </p>
        </div>
        <Link className="btn btn-primary" to="/report">
          <PlusIcon size={18} />
          Report another item
        </Link>
      </section>

      {notice && (
        <Alert onDismiss={() => setNotice("")} variant="success">
          {notice}
        </Alert>
      )}
      {error && (
        <Alert onDismiss={() => setError("")} variant="error">
          {error}
        </Alert>
      )}

      {items.length > 0 && (
        <div className="toolbar">
          <div className="toolbar-row justify-between">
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
              footerAction={
                <div className="button-group w-full justify-between">
                  <Link className="card-link" to={`/items/${item._id}`}>
                    Details
                  </Link>
                  <div className="button-group gap-6">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditingItem(item)}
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
              item={item}
              key={item._id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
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
              <Link className="btn btn-primary" to="/report">
                Create your first report
              </Link>
            )
          }
          description={
            hasFilters
              ? "Try clearing your filters to view all of your reports."
              : "Report a lost or found item to share it with your campus community."
          }
          icon={BoxIcon}
          title={
            hasFilters ? "No reports match these filters" : "You haven’t posted any reports yet"
          }
        />
      )}

      <EditItemModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSaved={handleSaved}
      />

      <ConfirmModal
        confirmLabel="Delete report"
        isBusy={isDeleting}
        isOpen={Boolean(itemToDelete)}
        message={`Are you sure you want to delete “${itemToDelete?.title}”? Any claims linked to this report will also be removed.`}
        onCancel={() => setItemToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete report?"
      />
    </div>
  );
};

export default MyItemsPage;
