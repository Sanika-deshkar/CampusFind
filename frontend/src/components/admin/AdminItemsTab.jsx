import { Link } from "react-router";
import { ITEM_CATEGORIES, formatDate } from "../../lib/constants.js";
import { BoxIcon, EditIcon, SearchIcon, TrashIcon } from "../Icons.jsx";
import { EmptyState, StatusBadge } from "../UI.jsx";

const AdminItemsTab = ({
  items,
  search,
  typeFilter,
  categoryFilter,
  statusFilter,
  statusUpdatingId,
  onSearchChange,
  onTypeChange,
  onCategoryChange,
  onStatusChange,
  onResetFilters,
  onToggleStatus,
  onEditItem,
  onDeleteItem
}) => (
  <div id="admin-panel-items" role="tabpanel" aria-labelledby="admin-tab-items">
    <section className="toolbar" aria-label="Filter reported items">
      <div className="toolbar-row">
        <div className="search-input-wrap">
          <SearchIcon size={16} className="search-icon" />
          <input
            aria-label="Search items"
            className="search-input"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by title, location, or description…"
            type="search"
            value={search}
          />
        </div>
        <select
          aria-label="Filter by type"
          className="filter-select"
          onChange={(event) => onTypeChange(event.target.value)}
          value={typeFilter}
        >
          <option value="">All types</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
        <select
          aria-label="Filter by category"
          className="filter-select"
          onChange={(event) => onCategoryChange(event.target.value)}
          value={categoryFilter}
        >
          <option value="">All categories</option>
          {ITEM_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          className="filter-select"
          onChange={(event) => onStatusChange(event.target.value)}
          value={statusFilter}
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
        </select>
        {(search || typeFilter || categoryFilter || statusFilter) && (
          <button className="btn btn-ghost btn-sm" onClick={onResetFilters} type="button">
            Reset
          </button>
        )}
      </div>
    </section>

    {items.length > 0 ? (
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
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    <Link className="table-primary-cell" to={`/items/${item._id}`}>
                      {item.title}
                    </Link>
                    <span className="table-subtext">{item.location}</span>
                  </td>
                  <td>
                    <StatusBadge status={item.type} />
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-secondary btn-sm"
                        disabled={statusUpdatingId === item._id}
                        onClick={() => onToggleStatus(item)}
                        type="button"
                      >
                        {statusUpdatingId === item._id
                          ? "Saving…"
                          : item.status === "open"
                            ? "Resolve"
                            : "Reopen"}
                      </button>
                      <button
                        aria-label={`Edit ${item.title}`}
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEditItem(item)}
                        type="button"
                      >
                        <EditIcon size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${item.title}`}
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteItem(item)}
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
        action={
          <button className="btn btn-secondary" onClick={onResetFilters} type="button">
            Reset filters
          </button>
        }
        description="Try changing your search text or clearing filters."
        icon={BoxIcon}
        title="No matching items"
      />
    )}
  </div>
);

export default AdminItemsTab;
