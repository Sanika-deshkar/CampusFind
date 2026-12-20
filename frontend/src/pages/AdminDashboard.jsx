import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../lib/api.js";
import {
  ITEM_CATEGORIES,
  formatDate,
  getApiErrorMessage,
  getDisplayName
} from "../lib/constants.js";
import {
  BoxIcon,
  EditIcon,
  RefreshIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon
} from "../components/Icons.jsx";
import {
  Alert,
  ConfirmModal,
  EmptyState,
  ItemFormFields,
  LoadingState,
  Modal,
  StatusBadge
} from "../components/UI.jsx";

const AdminDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = ["overview", "items", "claims"].includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : "overview";

  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Item filters
  const [itemSearch, setItemSearch] = useState("");
  const [itemTypeFilter, setItemTypeFilter] = useState("");
  const [itemCategoryFilter, setItemCategoryFilter] = useState("");
  const [itemStatusFilter, setItemStatusFilter] = useState("");
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  // Item edit modal
  const [editingItem, setEditingItem] = useState(null);
  const [draft, setDraft] = useState(null);
  const [editError, setEditError] = useState("");
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [isSavingItem, setIsSavingItem] = useState(false);

  // Item delete confirmation
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  // Claim filters & modals
  const [claimSearch, setClaimSearch] = useState("");
  const [claimStatusFilter, setClaimStatusFilter] = useState("pending");
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [claimDecision, setClaimDecision] = useState(null); // { claim, status }
  const [adminNote, setAdminNote] = useState("");
  const [isDecidingClaim, setIsDecidingClaim] = useState(false);

  const openClaimDecision = (claim, status) => {
    setSelectedClaim(null);
    setAdminNote("");
    setClaimDecision({ claim, status });
  };

  const loadData = useCallback(() => {
    setIsLoading(true);
    setError("");
    return Promise.all([api.get("/items"), api.get("/claims")])
      .then(([itemsBody, claimsBody]) => {
        setItems(itemsBody.items || []);
        setClaims(claimsBody.claims || []);
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next);
  };

  // Summary statistics derived from live MongoDB data
  const stats = useMemo(() => ({
    totalItems: items.length,
    openItems: items.filter((item) => item.status === "open").length,
    resolvedItems: items.filter((item) => item.status === "resolved").length,
    lostItems: items.filter((item) => item.type === "lost").length,
    foundItems: items.filter((item) => item.type === "found").length,
    pendingClaims: claims.filter((claim) => claim.status === "pending").length,
    approvedClaims: claims.filter((claim) => claim.status === "approved").length,
    rejectedClaims: claims.filter((claim) => claim.status === "rejected").length
  }), [items, claims]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (itemTypeFilter && item.type !== itemTypeFilter) return false;
      if (itemCategoryFilter && item.category !== itemCategoryFilter) return false;
      if (itemStatusFilter && item.status !== itemStatusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.location} ${item.category} ${item.description || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, itemSearch, itemTypeFilter, itemCategoryFilter, itemStatusFilter]);

  const filteredClaims = useMemo(() => {
    const q = claimSearch.trim().toLowerCase();
    return claims.filter((claim) => {
      if (claimStatusFilter !== "all" && claim.status !== claimStatusFilter) return false;
      if (q) {
        const hay = `${claim.item?.title || ""} ${claim.claimer?.name || ""} ${claim.claimer?.email || ""} ${claim.message || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [claims, claimSearch, claimStatusFilter]);

  const toggleItemStatus = async (item) => {
    const nextStatus = item.status === "open" ? "resolved" : "open";
    setStatusUpdatingId(item._id);
    setError("");
    try {
      const body = await api.patch(`/items/${item._id}/status`, { status: nextStatus });
      setItems((prev) => prev.map((entry) => (entry._id === item._id ? body.item : entry)));
      // Keep claim item snapshots in sync.
      setClaims((prev) =>
        prev.map((claim) =>
          claim.item?._id === item._id
            ? { ...claim, item: { ...claim.item, status: body.item.status } }
            : claim
        )
      );
      setNotice(`Marked “${item.title}” as ${nextStatus}.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setStatusUpdatingId(null);
    }
  };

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

  const handleSaveItem = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!draft.title.trim()) nextErrors.title = "Title is required.";
    if (!draft.category) nextErrors.category = "Category is required.";
    if (!draft.location.trim()) nextErrors.location = "Location is required.";
    setEditFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSavingItem(true);
    setEditError("");
    try {
      const body = await api.patch(`/items/${editingItem._id}`, {
        type: draft.type,
        title: draft.title.trim(),
        category: draft.category,
        location: draft.location.trim(),
        description: draft.description.trim()
      });
      setItems((prev) => prev.map((entry) => (entry._id === editingItem._id ? body.item : entry)));
      setClaims((prev) =>
        prev.map((claim) =>
          claim.item?._id === editingItem._id ? { ...claim, item: body.item } : claim
        )
      );
      setNotice(`Updated report “${body.item.title}”.`);
      setEditingItem(null);
      setDraft(null);
    } catch (requestError) {
      setEditError(getApiErrorMessage(requestError));
    } finally {
      setIsSavingItem(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    setIsDeletingItem(true);
    setError("");
    try {
      await api.delete(`/items/${itemToDelete._id}`);
      setItems((prev) => prev.filter((entry) => entry._id !== itemToDelete._id));
      setClaims((prev) => prev.filter((claim) => claim.item?._id !== itemToDelete._id));
      setNotice(`Deleted “${itemToDelete.title}” and any linked claims.`);
      setItemToDelete(null);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setItemToDelete(null);
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleClaimDecision = async (event) => {
    if (event) event.preventDefault();
    if (!claimDecision) return;
    const { claim, status } = claimDecision;
    setIsDecidingClaim(true);
    setError("");
    try {
      const body = await api.patch(`/claims/${claim._id}/status`, {
        status,
        adminNote: adminNote.trim()
      });
      const updatedItemId = claim.item?._id;

      // Refresh both claims and items so competing rejected claims and resolved items reflect immediately.
      if (status === "approved" && updatedItemId) {
        await loadData();
        const extra = body.autoRejectedCount > 0
          ? ` ${body.autoRejectedCount} competing pending claim(s) were automatically rejected.`
          : "";
        setNotice(`Claim approved and “${claim.item.title}” marked as resolved.${extra}`);
      } else {
        setClaims((prev) =>
          prev.map((entry) => (entry._id === claim._id ? body.claim || { ...entry, status } : entry))
        );
        setNotice(`Claim for “${claim.item?.title || "item"}” was rejected.`);
      }

      if (selectedClaim?._id === claim._id) {
        setSelectedClaim(body.claim || { ...claim, status });
      }
      setClaimDecision(null);
      setAdminNote("");
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setClaimDecision(null);
      setAdminNote("");
    } finally {
      setIsDecidingClaim(false);
    }
  };

  const resetItemFilters = () => {
    setItemSearch("");
    setItemTypeFilter("");
    setItemCategoryFilter("");
    setItemStatusFilter("");
  };

  const pendingClaimsList = claims.filter((c) => c.status === "pending");

  return (
    <div className="page-section">
      <section className="page-header">
        <div>
          <p className="eyebrow">Admin Workspace</p>
          <h1>
            {activeTab === "items"
              ? "Manage items"
              : activeTab === "claims"
                ? "Review claims"
                : "Admin dashboard"}
          </h1>
          <p className="page-subtitle">
            {activeTab === "items"
              ? "Search, edit, resolve, or remove reported campus belongings."
              : activeTab === "claims"
                ? "Inspect private ownership proof and approve or reject claims."
                : "Live overview of CampusFind reports, claims, and pending actions."}
          </p>
        </div>
        <button className="btn btn-secondary" disabled={isLoading} onClick={loadData} type="button">
          <RefreshIcon size={16} />
          Refresh data
        </button>
      </section>

      <div className="tabs" role="tablist" aria-label="Admin sections">
        {[
          { key: "overview", label: "Overview" },
          { key: "items", label: `Items (${stats.totalItems})` },
          { key: "claims", label: `Claims (${stats.pendingClaims} pending)` }
        ].map((tab) => (
          <button
            aria-selected={activeTab === tab.key}
            className={activeTab === tab.key ? "tab-btn active" : "tab-btn"}
            key={tab.key}
            onClick={() => setTab(tab.key)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && <Alert variant="success" onDismiss={() => setNotice("")}>{notice}</Alert>}
      {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

      {isLoading ? (
        <LoadingState label="Loading admin workspace…" />
      ) : (
        <>
          {/* ---------------- OVERVIEW TAB ---------------- */}
          {activeTab === "overview" && (
            <>
              <section className="stats-grid" aria-label="CampusFind statistics">
                <div className="stat-card">
                  <span className="stat-label">Total items</span>
                  <strong className="stat-value">{stats.totalItems}</strong>
                  <span className="stat-hint">{stats.lostItems} lost · {stats.foundItems} found</span>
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
                  <div className="section-header" style={{ marginBottom: "16px" }}>
                    <h2>Pending claims</h2>
                    <button className="btn btn-ghost btn-sm" onClick={() => setTab("claims")} type="button">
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
                              {getDisplayName(claim.claimer)} ({claim.claimer?.email || "unknown"}) · {formatDate(claim.createdAt)}
                            </span>
                          </div>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedClaim(claim)}
                            type="button"
                          >
                            Review
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={ShieldIcon}
                      title="All caught up"
                      description="There are no pending claims waiting for review."
                    />
                  )}
                </div>

                <div className="panel">
                  <div className="section-header" style={{ marginBottom: "16px" }}>
                    <h2>Recent reports</h2>
                    <button className="btn btn-ghost btn-sm" onClick={() => setTab("items")} type="button">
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
                      icon={BoxIcon}
                      title="No items reported"
                      description="Campus item reports will appear here."
                    />
                  )}
                </div>
              </section>
            </>
          )}

          {/* ---------------- ITEMS TAB ---------------- */}
          {activeTab === "items" && (
            <>
              <section className="toolbar" aria-label="Filter reported items">
                <div className="toolbar-row">
                  <div className="search-input-wrap">
                    <SearchIcon size={16} className="search-icon" />
                    <input
                      aria-label="Search items"
                      className="search-input"
                      onChange={(event) => setItemSearch(event.target.value)}
                      placeholder="Search by title, location, or description…"
                      type="search"
                      value={itemSearch}
                    />
                  </div>
                  <select
                    aria-label="Filter by type"
                    className="filter-select"
                    onChange={(event) => setItemTypeFilter(event.target.value)}
                    value={itemTypeFilter}
                  >
                    <option value="">All types</option>
                    <option value="lost">Lost</option>
                    <option value="found">Found</option>
                  </select>
                  <select
                    aria-label="Filter by category"
                    className="filter-select"
                    onChange={(event) => setItemCategoryFilter(event.target.value)}
                    value={itemCategoryFilter}
                  >
                    <option value="">All categories</option>
                    {ITEM_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by status"
                    className="filter-select"
                    onChange={(event) => setItemStatusFilter(event.target.value)}
                    value={itemStatusFilter}
                  >
                    <option value="">All statuses</option>
                    <option value="open">Open</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  {(itemSearch || itemTypeFilter || itemCategoryFilter || itemStatusFilter) && (
                    <button className="btn btn-ghost btn-sm" onClick={resetItemFilters} type="button">
                      Reset
                    </button>
                  )}
                </div>
              </section>

              {filteredItems.length > 0 ? (
                <div className="panel panel-flush">
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Type</th>
                          <th>Category</th>
                          <th>Status</th>
                          <th>Reported</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredItems.map((item) => (
                          <tr key={item._id}>
                            <td>
                              <Link className="table-primary-cell" to={`/items/${item._id}`}>
                                {item.title}
                              </Link>
                              <span className="table-subtext">{item.location}</span>
                            </td>
                            <td><StatusBadge status={item.type} /></td>
                            <td>{item.category}</td>
                            <td><StatusBadge status={item.status} /></td>
                            <td>{formatDate(item.createdAt)}</td>
                            <td>
                              <div className="table-actions">
                                <button
                                  className="btn btn-secondary btn-sm"
                                  disabled={statusUpdatingId === item._id}
                                  onClick={() => toggleItemStatus(item)}
                                  type="button"
                                >
                                  {statusUpdatingId === item._id
                                    ? "Saving…"
                                    : item.status === "open" ? "Resolve" : "Reopen"}
                                </button>
                                <button
                                  aria-label={`Edit ${item.title}`}
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => openEditModal(item)}
                                  type="button"
                                >
                                  <EditIcon size={15} />
                                </button>
                                <button
                                  aria-label={`Delete ${item.title}`}
                                  className="btn btn-danger btn-sm"
                                  onClick={() => setItemToDelete(item)}
                                  type="button"
                                >
                                  <TrashIcon size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={BoxIcon}
                  title="No matching items"
                  description="Try changing your search text or clearing filters."
                  action={
                    <button className="btn btn-secondary" onClick={resetItemFilters} type="button">
                      Reset filters
                    </button>
                  }
                />
              )}
            </>
          )}

          {/* ---------------- CLAIMS TAB ---------------- */}
          {activeTab === "claims" && (
            <>
              <section className="toolbar" aria-label="Filter submitted claims">
                <div className="toolbar-row" style={{ justifyContent: "space-between" }}>
                  <div className="tabs" role="group" aria-label="Claim status">
                    {[
                      { value: "pending", label: `Pending (${stats.pendingClaims})` },
                      { value: "approved", label: `Approved (${stats.approvedClaims})` },
                      { value: "rejected", label: `Rejected (${stats.rejectedClaims})` },
                      { value: "all", label: `All (${claims.length})` }
                    ].map((opt) => (
                      <button
                        aria-pressed={claimStatusFilter === opt.value}
                        className={claimStatusFilter === opt.value ? "tab-btn active" : "tab-btn"}
                        key={opt.value}
                        onClick={() => setClaimStatusFilter(opt.value)}
                        type="button"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="search-input-wrap" style={{ maxWidth: "320px" }}>
                    <SearchIcon size={16} className="search-icon" />
                    <input
                      aria-label="Search claims"
                      className="search-input"
                      onChange={(event) => setClaimSearch(event.target.value)}
                      placeholder="Search item, claimant, or email…"
                      type="search"
                      value={claimSearch}
                    />
                  </div>
                </div>
              </section>

              {filteredClaims.length > 0 ? (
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
                        {filteredClaims.map((claim) => {
                          const canApprove = Boolean(
                            claim.status === "pending" &&
                            claim.item &&
                            claim.item.status === "open"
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
                                <span className="table-subtext">{claim.claimer?.email || "Unknown account"}</span>
                              </td>
                              <td>{formatDate(claim.createdAt)}</td>
                              <td><StatusBadge status={claim.status} /></td>
                              <td>
                                <div className="table-actions">
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setSelectedClaim(claim)}
                                    type="button"
                                  >
                                    Details
                                  </button>
                                  {claim.status === "pending" && (
                                    <>
                                      <button
                                        className="btn btn-primary btn-sm"
                                        disabled={!canApprove}
                                        onClick={() => openClaimDecision(claim, "approved")}
                                        title={canApprove ? "Approve claim" : "Item is not open"}
                                        type="button"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        className="btn btn-danger btn-sm"
                                        onClick={() => openClaimDecision(claim, "rejected")}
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
                  icon={ShieldIcon}
                  title={`No ${claimStatusFilter === "all" ? "" : `${claimStatusFilter} `}claims`}
                  description="Submitted student claims matching your filter will appear here."
                />
              )}
            </>
          )}
        </>
      )}

      {/* ---------------- CLAIM DETAIL MODAL ---------------- */}
      <Modal
        isOpen={Boolean(selectedClaim)}
        title="Claim details"
        description={selectedClaim ? `Submitted ${formatDate(selectedClaim.createdAt)}` : undefined}
        onClose={() => setSelectedClaim(null)}
      >
        {selectedClaim && (
          <div className="form-stack">
            <div className="claim-card-header">
              <div>
                <p className="subtle-copy">Item</p>
                <h3>
                  {selectedClaim.item ? (
                    <Link className="text-link" to={`/items/${selectedClaim.item._id}`}>
                      {selectedClaim.item.title}
                    </Link>
                  ) : (
                    "Item no longer available"
                  )}
                </h3>
                {selectedClaim.item && (
                  <p className="subtle-copy">
                    {selectedClaim.item.category} · {selectedClaim.item.location} · Status: {selectedClaim.item.status}
                  </p>
                )}
              </div>
              <StatusBadge status={selectedClaim.status} />
            </div>

            <div>
              <p className="subtle-copy">Claimant</p>
              <strong>{getDisplayName(selectedClaim.claimer)}</strong>
              <p className="subtle-copy">{selectedClaim.claimer?.email || "Unknown account"}</p>
            </div>

            <div className="proof-box">
              <p className="proof-label">Private ownership proof</p>
              <p className="proof-text">{selectedClaim.message}</p>
            </div>

            {selectedClaim.status !== "pending" && (selectedClaim.adminNote || selectedClaim.reviewedBy) && (
              <div className="pickup-details-box">
                <p className="proof-label">
                  {selectedClaim.status === "approved" ? "Pickup details shared with claimant" : "Decision note"}
                </p>
                {selectedClaim.adminNote && (
                  <p className="proof-text" style={{ marginBottom: "6px" }}>{selectedClaim.adminNote}</p>
                )}
                {selectedClaim.reviewedBy && (
                  <p className="subtle-copy">
                    Reviewed by {getDisplayName(selectedClaim.reviewedBy)} ({selectedClaim.reviewedBy.email})
                    {selectedClaim.reviewedAt ? ` · ${formatDate(selectedClaim.reviewedAt)}` : ""}
                  </p>
                )}
              </div>
            )}

            {selectedClaim.status === "pending" && (
              <div className="modal-footer" style={{ marginTop: "6px" }}>
                <button
                  className="btn btn-danger"
                  onClick={() => openClaimDecision(selectedClaim, "rejected")}
                  type="button"
                >
                  Reject claim
                </button>
                <button
                  className="btn btn-primary"
                  disabled={!selectedClaim.item || selectedClaim.item.status !== "open"}
                  onClick={() => openClaimDecision(selectedClaim, "approved")}
                  type="button"
                >
                  Approve claim
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ---------------- CLAIM DECISION MODAL (WITH PICKUP INSTRUCTIONS / REASON) ---------------- */}
      <Modal
        isOpen={Boolean(claimDecision)}
        title={claimDecision?.status === "approved" ? "Approve claim & send pickup details" : "Reject this claim?"}
        onClose={() => {
          if (!isDecidingClaim) {
            setClaimDecision(null);
            setAdminNote("");
          }
        }}
        size="sm"
      >
        {claimDecision && (
          <form className="form-stack" onSubmit={handleClaimDecision}>
            <p className="modal-confirm-copy">
              {claimDecision.status === "approved"
                ? `Approving ${getDisplayName(claimDecision.claim?.claimer)}'s claim marks “${claimDecision.claim?.item?.title}” as resolved and auto-rejects competing pending claims. Your admin name and email will be shared privately with the claimant for pickup.`
                : "Rejecting this claim cannot be undone. The claimant will see “Rejected” in their claim history."}
            </p>

            <label className="field-label">
              <span className="field-label-row">
                <span>
                  {claimDecision.status === "approved"
                    ? "Pickup instructions (optional)"
                    : "Reason for rejection (optional)"}
                </span>
                <span className="char-count">{adminNote.length}/500</span>
              </span>
              <textarea
                maxLength={500}
                onChange={(event) => setAdminNote(event.target.value)}
                placeholder={
                  claimDecision.status === "approved"
                    ? "e.g., Main Security Desk, Room 102 (Mon–Fri, 10 AM–4 PM). Please bring your Student ID."
                    : "e.g., The ownership details provided did not match the item."
                }
                rows={3}
                value={adminNote}
              />
            </label>

            <div className="modal-footer" style={{ marginTop: "6px" }}>
              <button
                className="btn btn-secondary"
                disabled={isDecidingClaim}
                onClick={() => {
                  setClaimDecision(null);
                  setAdminNote("");
                }}
                type="button"
              >
                Cancel
              </button>
              <button
                className={`btn ${claimDecision.status === "approved" ? "btn-primary" : "btn-danger-solid"}`}
                disabled={isDecidingClaim}
                type="submit"
              >
                {isDecidingClaim
                  ? "Please wait…"
                  : claimDecision.status === "approved" ? "Approve claim" : "Reject claim"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ---------------- EDIT ITEM MODAL ---------------- */}
      <Modal
        isOpen={Boolean(editingItem && draft)}
        title="Edit item report"
        onClose={() => {
          if (!isSavingItem) {
            setEditingItem(null);
            setDraft(null);
          }
        }}
      >
        {draft && (
          <form className="form-stack" onSubmit={handleSaveItem} noValidate>
            {editError && <Alert variant="error" onDismiss={() => setEditError("")}>{editError}</Alert>}
            <ItemFormFields
              form={draft}
              onChange={(event) => {
                const { name, value } = event.target;
                setDraft((prev) => ({ ...prev, [name]: value }));
                if (editFieldErrors[name]) {
                  setEditFieldErrors((prev) => ({ ...prev, [name]: "" }));
                }
              }}
              errors={editFieldErrors}
            />
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                disabled={isSavingItem}
                onClick={() => {
                  setEditingItem(null);
                  setDraft(null);
                }}
                type="button"
              >
                Cancel
              </button>
              <button className="btn btn-primary" disabled={isSavingItem} type="submit">
                {isSavingItem ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ---------------- DELETE ITEM CONFIRM MODAL ---------------- */}
      <ConfirmModal
        isOpen={Boolean(itemToDelete)}
        title="Delete item report?"
        message={`This permanently deletes “${itemToDelete?.title}” and all claims associated with it.`}
        confirmLabel="Delete item"
        isBusy={isDeletingItem}
        onCancel={() => setItemToDelete(null)}
        onConfirm={handleDeleteItem}
      />
    </div>
  );
};

export default AdminDashboard;
