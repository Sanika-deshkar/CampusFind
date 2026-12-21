import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../lib/api.js";
import { getApiErrorMessage } from "../lib/constants.js";
import { RefreshIcon } from "../components/Icons.jsx";
import { Alert, ConfirmModal, LoadingState } from "../components/UI.jsx";
import EditItemModal from "../components/EditItemModal.jsx";
import AdminOverviewTab from "../components/admin/AdminOverviewTab.jsx";
import AdminItemsTab from "../components/admin/AdminItemsTab.jsx";
import AdminClaimsTab from "../components/admin/AdminClaimsTab.jsx";
import { ClaimDecisionModal, ClaimDetailModal } from "../components/admin/ClaimModals.jsx";

const ADMIN_TABS = ["overview", "items", "claims"];

const AdminDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = ADMIN_TABS.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : "overview";
  const isMountedRef = useRef(true);

  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Item filters & actions
  const [itemSearch, setItemSearch] = useState("");
  const [itemTypeFilter, setItemTypeFilter] = useState("");
  const [itemCategoryFilter, setItemCategoryFilter] = useState("");
  const [itemStatusFilter, setItemStatusFilter] = useState("");
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  // Claim filters & modals
  const [claimSearch, setClaimSearch] = useState("");
  const [claimStatusFilter, setClaimStatusFilter] = useState("pending");
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [claimDecision, setClaimDecision] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [isDecidingClaim, setIsDecidingClaim] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadData = useCallback(() => {
    setIsLoading(true);
    setError("");
    return Promise.all([api.get("/items?limit=50"), api.get("/claims?limit=100")])
      .then(([itemsBody, claimsBody]) => {
        if (!isMountedRef.current) return;
        setItems(itemsBody.items || []);
        setClaims(claimsBody.claims || []);
      })
      .catch((requestError) => {
        if (isMountedRef.current) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (isMountedRef.current) setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next);
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = -1;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % ADMIN_TABS.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + ADMIN_TABS.length) % ADMIN_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = ADMIN_TABS.length - 1;
    if (nextIndex >= 0) {
      event.preventDefault();
      const targetTab = ADMIN_TABS[nextIndex];
      setTab(targetTab);
      document.getElementById(`admin-tab-${targetTab}`)?.focus();
    }
  };

  const stats = useMemo(
    () => ({
      totalItems: items.length,
      openItems: items.filter((item) => item.status === "open").length,
      resolvedItems: items.filter((item) => item.status === "resolved").length,
      lostItems: items.filter((item) => item.type === "lost").length,
      foundItems: items.filter((item) => item.type === "found").length,
      pendingClaims: claims.filter((claim) => claim.status === "pending").length,
      approvedClaims: claims.filter((claim) => claim.status === "approved").length,
      rejectedClaims: claims.filter((claim) => claim.status === "rejected").length
    }),
    [items, claims]
  );

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (itemTypeFilter && item.type !== itemTypeFilter) return false;
      if (itemCategoryFilter && item.category !== itemCategoryFilter) return false;
      if (itemStatusFilter && item.status !== itemStatusFilter) return false;
      if (q) {
        const hay =
          `${item.title} ${item.location} ${item.category} ${item.description || ""}`.toLowerCase();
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
        const hay =
          `${claim.item?.title || ""} ${claim.claimer?.name || ""} ${claim.claimer?.email || ""} ${claim.message || ""}`.toLowerCase();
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

  const handleItemSaved = (updatedItem) => {
    setItems((prev) => prev.map((entry) => (entry._id === updatedItem._id ? updatedItem : entry)));
    setClaims((prev) =>
      prev.map((claim) =>
        claim.item?._id === updatedItem._id ? { ...claim, item: updatedItem } : claim
      )
    );
    setNotice(`Updated report “${updatedItem.title}”.`);
    setEditingItem(null);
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
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsDeletingItem(false);
      setItemToDelete(null);
    }
  };

  const openClaimDecision = (claim, status) => {
    setSelectedClaim(null);
    setAdminNote("");
    setClaimDecision({ claim, status });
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
      if (status === "approved" && claim.item?._id) {
        await loadData();
        const extra =
          body.autoRejectedCount > 0
            ? ` ${body.autoRejectedCount} competing pending claim(s) were automatically rejected.`
            : "";
        setNotice(`Claim approved and “${claim.item.title}” marked as resolved.${extra}`);
      } else {
        setClaims((prev) =>
          prev.map((entry) =>
            entry._id === claim._id ? body.claim || { ...entry, status } : entry
          )
        );
        setNotice(`Claim for “${claim.item?.title || "item"}” was rejected.`);
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setClaimDecision(null);
      setAdminNote("");
      setIsDecidingClaim(false);
    }
  };

  const resetItemFilters = () => {
    setItemSearch("");
    setItemTypeFilter("");
    setItemCategoryFilter("");
    setItemStatusFilter("");
  };

  const tabMeta = [
    { key: "overview", label: "Overview" },
    { key: "items", label: `Items (${stats.totalItems})` },
    { key: "claims", label: `Claims (${stats.pendingClaims} pending)` }
  ];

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
        {tabMeta.map((tab, index) => (
          <button
            aria-controls={`admin-panel-${tab.key}`}
            aria-selected={activeTab === tab.key}
            className={activeTab === tab.key ? "tab-btn active" : "tab-btn"}
            id={`admin-tab-${tab.key}`}
            key={tab.key}
            onClick={() => setTab(tab.key)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            role="tab"
            tabIndex={activeTab === tab.key ? 0 : -1}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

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

      {isLoading ? (
        <LoadingState label="Loading admin workspace…" />
      ) : (
        <>
          {activeTab === "overview" && (
            <AdminOverviewTab
              items={items}
              onOpenTab={setTab}
              onSelectClaim={setSelectedClaim}
              pendingClaimsList={claims.filter((c) => c.status === "pending")}
              stats={stats}
            />
          )}
          {activeTab === "items" && (
            <AdminItemsTab
              categoryFilter={itemCategoryFilter}
              items={filteredItems}
              onCategoryChange={setItemCategoryFilter}
              onDeleteItem={setItemToDelete}
              onEditItem={setEditingItem}
              onResetFilters={resetItemFilters}
              onSearchChange={setItemSearch}
              onStatusChange={setItemStatusFilter}
              onToggleStatus={toggleItemStatus}
              onTypeChange={setItemTypeFilter}
              search={itemSearch}
              statusFilter={itemStatusFilter}
              statusUpdatingId={statusUpdatingId}
              typeFilter={itemTypeFilter}
            />
          )}
          {activeTab === "claims" && (
            <AdminClaimsTab
              claims={filteredClaims}
              onOpenDecision={openClaimDecision}
              onSearchChange={setClaimSearch}
              onSelectClaim={setSelectedClaim}
              onStatusChange={setClaimStatusFilter}
              search={claimSearch}
              stats={stats}
              statusFilter={claimStatusFilter}
              totalClaims={claims.length}
            />
          )}
        </>
      )}

      <ClaimDetailModal
        claim={selectedClaim}
        onClose={() => setSelectedClaim(null)}
        onOpenDecision={openClaimDecision}
      />
      <ClaimDecisionModal
        adminNote={adminNote}
        decision={claimDecision}
        isBusy={isDecidingClaim}
        onClose={() => {
          setClaimDecision(null);
          setAdminNote("");
        }}
        onNoteChange={setAdminNote}
        onSubmit={handleClaimDecision}
      />
      <EditItemModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSaved={handleItemSaved}
      />
      <ConfirmModal
        confirmLabel="Delete item"
        isBusy={isDeletingItem}
        isOpen={Boolean(itemToDelete)}
        message={`This permanently deletes “${itemToDelete?.title}” and all claims associated with it.`}
        onCancel={() => setItemToDelete(null)}
        onConfirm={handleDeleteItem}
        title="Delete item report?"
      />
    </div>
  );
};

export default AdminDashboard;
