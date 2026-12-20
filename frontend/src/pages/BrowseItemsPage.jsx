import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { ITEM_CATEGORIES, ITEM_STATUSES, getApiErrorMessage } from "../lib/constants.js";
import { PlusIcon, SearchIcon } from "../components/Icons.jsx";
import { Alert, EmptyState, ItemCard, LoadingState, Pagination } from "../components/UI.jsx";

const ITEMS_PER_PAGE = 9;

const BrowseItemsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read filters from URL so refresh and shared links preserve the view.
  const type = searchParams.get("type") || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";
  const queryParam = searchParams.get("q") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [searchInput, setSearchInput] = useState(queryParam);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: ITEMS_PER_PAGE, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  const updateFilter = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) next.set(key, String(value));
      else next.delete(key);
    });
    // Reset to page 1 whenever a filter changes.
    if (!Object.hasOwn(updates, "page")) {
      next.delete("page");
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    updateFilter({ q: searchInput.trim() });
  };

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError("");

    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    if (queryParam) params.set("q", queryParam);
    params.set("page", String(page));
    params.set("limit", String(ITEMS_PER_PAGE));

    api.get(`/items?${params.toString()}`)
      .then((body) => {
        if (!isCurrent) return;
        setItems(body.items || []);
        setPagination(body.pagination || { page: 1, limit: ITEMS_PER_PAGE, total: (body.items || []).length, totalPages: 1 });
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
  }, [type, category, status, queryParam, page]);

  const hasActiveFilters = Boolean(type || category || status || queryParam);

  return (
    <div className="page-section">
      <section className="page-header">
        <div>
          <p className="eyebrow">Campus Board</p>
          <h1>Lost &amp; found items</h1>
          <p className="page-subtitle">Search, filter, and browse belongings reported across campus.</p>
        </div>
        <Link className="btn btn-primary" to="/report">
          <PlusIcon size={18} />
          Report an item
        </Link>
      </section>

      {!(type === "found" && status === "open") && (
        <Alert variant="info">
          <div className="claim-tip-row">
            <span>
              <strong>Looking for your lost item?</strong> Click{" "}
              <strong>Claim this item</strong> on any <strong>Found · Open</strong> report to send
              private proof to the admin team.
            </span>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => updateFilter({ type: "found", status: "open" })}
              type="button"
            >
              Show claimable items
            </button>
          </div>
        </Alert>
      )}

      <section className="toolbar" aria-label="Search and filter items">
        <div className="toolbar-row" style={{ justifyContent: "space-between" }}>
          <div className="tabs" role="group" aria-label="Filter by type">
            {[
              { value: "", label: "All items" },
              { value: "lost", label: "Lost" },
              { value: "found", label: "Found" }
            ].map((option) => (
              <button
                aria-pressed={type === option.value}
                className={type === option.value ? "tab-btn active" : "tab-btn"}
                key={option.value || "all"}
                onClick={() => updateFilter({ type: option.value })}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button className="btn btn-ghost btn-sm" onClick={resetFilters} type="button">
              Reset filters
            </button>
          )}
        </div>

        <form className="toolbar-row" onSubmit={handleSearchSubmit}>
          <div className="search-input-wrap">
            <SearchIcon size={16} className="search-icon" />
            <input
              aria-label="Search items"
              className="search-input"
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by item title, location, or description…"
              type="search"
              value={searchInput}
            />
          </div>

          <select
            aria-label="Filter by category"
            className="filter-select"
            onChange={(event) => updateFilter({ category: event.target.value })}
            value={category}
          >
            <option value="">All categories</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            className="filter-select"
            onChange={(event) => updateFilter({ status: event.target.value })}
            value={status}
          >
            <option value="">All statuses</option>
            {ITEM_STATUSES.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <button className="btn btn-secondary" type="submit">Search</button>
        </form>
      </section>

      {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

      {!isLoading && !error && (
        <div className="results-summary">
          <span>
            {pagination.total} {pagination.total === 1 ? "report" : "reports"} found
            {queryParam ? ` for “${queryParam}”` : ""}
          </span>
          {pagination.totalPages > 1 && (
            <span>Page {pagination.page} of {pagination.totalPages}</span>
          )}
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading campus items…" />
      ) : items.length > 0 ? (
        <>
          <div className="item-grid">
            {items.map((item) => <ItemCard currentUser={user} item={item} key={item._id} />)}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => updateFilter({ page: nextPage })}
          />
        </>
      ) : (
        <EmptyState
          icon={SearchIcon}
          title={hasActiveFilters ? "No matching items found" : "No items reported yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search keywords or clearing your active filters."
              : "Be the first to report a lost or found belonging on campus."
          }
          action={
            hasActiveFilters ? (
              <button className="btn btn-secondary" onClick={resetFilters} type="button">
                Reset filters
              </button>
            ) : (
              <Link className="btn btn-primary" to="/report">Report an item</Link>
            )
          }
        />
      )}
    </div>
  );
};

export default BrowseItemsPage;
