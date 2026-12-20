import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const categories = ["Books", "Electronics", "Clothing", "Accessories", "Documents", "Other"];

const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });

const StatusMessage = ({ children, error = false }) => (
  <p className={error ? "form-error" : "muted-copy"} role={error ? "alert" : "status"}>{children}</p>
);

const ItemCard = ({ item }) => (
  <article className="item-card">
    <div className="item-card-topline">
      <span className={`item-type item-type-${item.type}`}>{item.type}</span>
      <span className="item-category">{item.category}</span>
    </div>
    <h2><Link to={`/items/${item._id}`}>{item.title}</Link></h2>
    <p className="item-description">{item.description || "No extra details provided."}</p>
    <div className="item-card-footer">
      <span>{item.location}</span>
      <span>{formatDate(item.createdAt)}</span>
    </div>
  </article>
);

export const BrowseItemsPage = () => {
  const [type, setType] = useState("");
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError("");
    api.get(`/items${type ? `?type=${encodeURIComponent(type)}` : ""}`)
      .then((body) => {
        if (isCurrent) setItems(body.items);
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
  }, [type]);

  return (
    <main className="page-wrap">
      <section className="page-heading">
        <div>
          <p className="eyebrow">The campus board</p>
          <h1>Lost and found</h1>
          <p className="muted-copy">Browse recent reports from around your campus.</p>
        </div>
        <Link className="primary-button button-link" to="/report">Post an item</Link>
      </section>
      <div className="filter-row" aria-label="Filter items by type">
        {[{ value: "", label: "All items" }, { value: "lost", label: "Lost" }, { value: "found", label: "Found" }].map((filter) => (
          <button
            aria-pressed={type === filter.value}
            className={type === filter.value ? "filter-button selected" : "filter-button"}
            key={filter.value || "all"}
            onClick={() => setType(filter.value)}
            type="button"
          >
            {filter.label}
          </button>
        ))}
      </div>
      {isLoading ? <StatusMessage>Loading campus items…</StatusMessage> : error ? <StatusMessage error>{error}</StatusMessage> : items.length ? (
        <div className="item-grid">{items.map((item) => <ItemCard item={item} key={item._id} />)}</div>
      ) : <StatusMessage>No items match this filter yet.</StatusMessage>}
    </main>
  );
};

export const ItemDetailPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [item, setItem] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    api.get(`/items/${id}`)
      .then((body) => {
        if (isCurrent) setItem(body.item);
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
  }, [id]);

  const submitClaim = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    try {
      await api.post("/claims", { itemId: item._id, message });
      setNotice("Your claim was sent privately to the CampusFind admin team.");
      setMessage("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOwner = isAuthenticated && user.id === item?.owner;
  const canClaim = item?.type === "found" && item.status === "open" && !isOwner;

  if (isLoading) return <main className="page-wrap"><StatusMessage>Loading item…</StatusMessage></main>;
  if (error && !item) return <main className="page-wrap"><StatusMessage error>{error}</StatusMessage><Link to="/items">Back to items</Link></main>;
  if (!item) return null;

  return (
    <main className="page-wrap narrow-page">
      <Link className="back-link" to="/items">← Back to items</Link>
      <article className="panel detail-panel">
        <div className="item-card-topline">
          <span className={`item-type item-type-${item.type}`}>{item.type}</span>
          <span className="item-category">{item.category}</span>
          <span className="status-pill">{item.status}</span>
        </div>
        <h1>{item.title}</h1>
        <p className="detail-description">{item.description || "No extra details provided."}</p>
        <dl className="detail-facts">
          <div><dt>Last seen</dt><dd>{item.location}</dd></div>
          <div><dt>Posted</dt><dd>{formatDate(item.createdAt)}</dd></div>
        </dl>
        {canClaim && (
          <section className="claim-box">
            <h2>Think this belongs to you?</h2>
            {isAuthLoading ? <StatusMessage>Checking your session…</StatusMessage> : !isAuthenticated ? (
              <p className="muted-copy"><Link to="/login" state={{ from: location }}>Sign in</Link> to send a private claim message.</p>
            ) : notice ? <StatusMessage>{notice}</StatusMessage> : (
              <form className="form-stack" onSubmit={submitClaim}>
                <label>
                  Proof of ownership
                  <textarea maxLength={1000} onChange={(event) => setMessage(event.target.value)} required rows={4} value={message} />
                </label>
                {error && <StatusMessage error>{error}</StatusMessage>}
                <button className="primary-button" disabled={isSubmitting} type="submit">{isSubmitting ? "Sending…" : "Send private claim"}</button>
              </form>
            )}
          </section>
        )}
      </article>
    </main>
  );
};

export const ReportItemPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ type: "lost", title: "", category: "", location: "", description: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (event) => setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  const submitItem = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await api.post("/items", form);
      navigate("/my-items", { state: { notice: "Your item report has been posted." } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="page-wrap narrow-page">
      <section className="panel form-panel">
        <p className="eyebrow">Help your community</p>
        <h1>Post an item</h1>
        <p className="muted-copy">Share enough detail for someone to recognize it. Photos are outside this MVP.</p>
        <form className="form-stack" onSubmit={submitItem}>
          <label>Report type
            <select name="type" onChange={updateField} value={form.type}>
              <option value="lost">I lost something</option>
              <option value="found">I found something</option>
            </select>
          </label>
          <label>Item name<input maxLength={120} name="title" onChange={updateField} required value={form.title} /></label>
          <label>Category
            <select name="category" onChange={updateField} required value={form.category}>
              <option disabled value="">Choose a category</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label>Location<input maxLength={160} name="location" onChange={updateField} required value={form.location} /></label>
          <label>Extra details<textarea maxLength={1500} name="description" onChange={updateField} rows={4} value={form.description} /></label>
          {error && <StatusMessage error>{error}</StatusMessage>}
          <button className="primary-button" disabled={isSubmitting} type="submit">{isSubmitting ? "Posting…" : "Post item"}</button>
        </form>
      </section>
    </main>
  );
};

export const MyItemsPage = () => {
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    api.get("/items/mine")
      .then((body) => {
        if (isCurrent) setItems(body.items);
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

  const startEditing = (item) => {
    setEditingId(item._id);
    setDraft({
      type: item.type,
      title: item.title,
      category: item.category,
      location: item.location,
      description: item.description || ""
    });
    setError("");
  };

  const saveItem = async (event) => {
    event.preventDefault();
    try {
      const body = await api.patch(`/items/${editingId}`, draft);
      setItems((current) => current.map((item) => item._id === editingId ? body.item : item));
      setEditingId(null);
      setDraft(null);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deleteItem = async (item) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    try {
      await api.delete(`/items/${item._id}`);
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateDraft = (event) => setDraft((current) => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <main className="page-wrap">
      <section className="page-heading">
        <div><p className="eyebrow">Your contributions</p><h1>My items</h1><p className="muted-copy">Keep track of the reports you’ve shared.</p></div>
        <Link className="primary-button button-link" to="/report">Post another item</Link>
      </section>
      {location.state?.notice && <StatusMessage>{location.state.notice}</StatusMessage>}
      {error && !isLoading && items.length > 0 && <StatusMessage error>{error}</StatusMessage>}
      {isLoading ? <StatusMessage>Loading your items…</StatusMessage> : error && items.length === 0 ? <StatusMessage error>{error}</StatusMessage> : items.length ? (
        <div className="item-grid">{items.map((item) => (
          <article className="item-card" key={item._id}>
            <div className="item-card-topline">
              <span className={`item-type item-type-${item.type}`}>{item.type}</span>
              <span className="status-pill">{item.status}</span>
            </div>
            <h2><Link to={`/items/${item._id}`}>{item.title}</Link></h2>
            <p className="item-description">{item.description || "No extra details provided."}</p>
            <div className="item-card-footer"><span>{item.location}</span><span>{formatDate(item.createdAt)}</span></div>
            {editingId === item._id && draft ? (
              <form className="form-stack item-edit-form" onSubmit={saveItem}>
                <label>Report type
                  <select name="type" onChange={updateDraft} value={draft.type}>
                    <option value="lost">Lost</option><option value="found">Found</option>
                  </select>
                </label>
                <label>Item name<input maxLength={120} name="title" onChange={updateDraft} required value={draft.title} /></label>
                <label>Category
                  <select name="category" onChange={updateDraft} required value={draft.category}>
                    {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>
                <label>Location<input maxLength={160} name="location" onChange={updateDraft} required value={draft.location} /></label>
                <label>Extra details<textarea maxLength={1500} name="description" onChange={updateDraft} rows={3} value={draft.description} /></label>
                <div className="item-actions">
                  <button className="primary-button" type="submit">Save changes</button>
                  <button className="secondary-button" onClick={() => { setEditingId(null); setDraft(null); }} type="button">Cancel</button>
                </div>
              </form>
            ) : (
              <div className="item-actions">
                <button className="secondary-button" onClick={() => startEditing(item)} type="button">Edit</button>
                <button className="danger-button" onClick={() => deleteItem(item)} type="button">Delete</button>
              </div>
            )}
          </article>
        ))}</div>
      ) : <section className="empty-panel"><h2>No reports yet</h2><p className="muted-copy">Post a lost or found item to get started.</p><Link className="text-link" to="/report">Create your first report</Link></section>}
    </main>
  );
};

export const MyClaimsPage = () => {
  const [claims, setClaims] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    api.get("/claims/mine")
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

  return (
    <main className="page-wrap">
      <section className="page-heading"><div><p className="eyebrow">Private claim history</p><h1>My claims</h1><p className="muted-copy">Only you and the admin team can see your proof messages.</p></div></section>
      {isLoading ? <StatusMessage>Loading your claims…</StatusMessage> : error ? <StatusMessage error>{error}</StatusMessage> : claims.length ? (
        <div className="claim-list">{claims.map((claim) => (
          <article className="panel claim-card" key={claim._id}>
            <div className="claim-card-heading"><div><p className="eyebrow">Claim for</p><h2>{claim.item?.title || "Item no longer available"}</h2></div><span className={`status-pill status-${claim.status}`}>{claim.status}</span></div>
            <p className="claim-message">{claim.message}</p>
            {claim.item && <Link className="text-link" to={`/items/${claim.item._id}`}>View item</Link>}
            <p className="claim-date">Sent {formatDate(claim.createdAt)}</p>
          </article>
        ))}</div>
      ) : <section className="empty-panel"><h2>No claims yet</h2><p className="muted-copy">If you recognize a found item, you can send a private claim.</p><Link className="text-link" to="/items">Browse found items</Link></section>}
    </main>
  );
};
