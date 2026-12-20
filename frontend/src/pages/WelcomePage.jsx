import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { BoxIcon } from "../components/Icons.jsx";
import { EmptyState, ItemCard, LoadingState } from "../components/UI.jsx";

const WelcomePage = () => {
  const { isAuthenticated, user } = useAuth();
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, openLost: 0, openFound: 0, resolved: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    api.get("/items")
      .then((body) => {
        if (!isCurrent) return;
        const allItems = body.items || [];
        setRecentItems(allItems.slice(0, 3));
        setStats({
          total: allItems.length,
          openLost: allItems.filter((item) => item.type === "lost" && item.status === "open").length,
          openFound: allItems.filter((item) => item.type === "found" && item.status === "open").length,
          resolved: allItems.filter((item) => item.status === "resolved").length
        });
      })
      .catch(() => {
        if (isCurrent) setError("Could not load live campus statistics right now.");
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const primaryDestination = isAuthenticated
    ? user?.role === "admin" ? "/admin" : "/dashboard"
    : "/register";

  return (
    <div className="page-section">
      <section className="hero-card">
        <div>
          <p className="eyebrow">Smart Campus Lost &amp; Found</p>
          <h1>Lost something on campus? Let’s bring it back.</h1>
          <p className="hero-copy">
            CampusFind connects students and campus staff to report lost belongings, list found
            items, and verify ownership privately before handing items back.
          </p>
          <div className="button-group">
            <Link className="btn btn-primary btn-lg" to="/items">Browse campus items</Link>
            <Link className="btn btn-secondary btn-lg" to={isAuthenticated ? "/report" : primaryDestination}>
              {isAuthenticated ? "Report an item" : "Get started"}
            </Link>
          </div>
        </div>

        <div className="hero-stats" aria-label="Live campus summary">
          <div className="hero-stat-box">
            <strong>{isLoading ? "—" : stats.openLost}</strong>
            <span>Active lost reports</span>
          </div>
          <div className="hero-stat-box">
            <strong>{isLoading ? "—" : stats.openFound}</strong>
            <span>Found items waiting for owners</span>
          </div>
          <div className="hero-stat-box">
            <strong>{isLoading ? "—" : stats.resolved}</strong>
            <span>Resolved returns</span>
          </div>
        </div>
      </section>

      <section className="page-section" style={{ gap: "14px" }}>
        <div className="section-header">
          <h2>How CampusFind works</h2>
        </div>
        <div className="steps-grid">
          <article className="step-card">
            <span className="step-number">1</span>
            <h3>Post a report</h3>
            <p>Share the item title, category, campus location, and helpful identifying details.</p>
          </article>
          <article className="step-card">
            <span className="step-number">2</span>
            <h3>Submit a private claim</h3>
            <p>Spot your item? Click <strong>Claim this item</strong> on any open found report to send private proof.</p>
          </article>
          <article className="step-card">
            <span className="step-number">3</span>
            <h3>Verified handover</h3>
            <p>Admins review each claim, approve valid owners, and automatically mark items resolved.</p>
          </article>
        </div>
      </section>

      <section className="page-section" style={{ gap: "14px" }}>
        <div className="section-header">
          <h2>Recently reported items</h2>
          <Link className="text-link" to="/items">View all items →</Link>
        </div>

        {isLoading ? (
          <LoadingState label="Loading recent reports…" />
        ) : error ? (
          <p className="subtle-copy">{error}</p>
        ) : recentItems.length > 0 ? (
          <div className="item-grid">
            {recentItems.map((item) => <ItemCard currentUser={user} item={item} key={item._id} />)}
          </div>
        ) : (
          <EmptyState
            icon={BoxIcon}
            title="No reports posted yet"
            description="Once students or staff post lost or found items, they will appear here."
            action={<Link className="btn btn-primary" to="/report">Post the first item</Link>}
          />
        )}
      </section>
    </div>
  );
};

export default WelcomePage;
