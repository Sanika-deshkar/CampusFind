import { Link } from "react-router";

const NotFoundPage = () => (
  <main className="status-screen">
    <span className="status-code">404 Not Found</span>
    <h1>This page isn’t on campus.</h1>
    <p>The link may be broken or the page may have moved. Try returning home or browsing reported items.</p>
    <div className="button-group" style={{ justifyContent: "center" }}>
      <Link className="btn btn-primary" to="/">Return home</Link>
      <Link className="btn btn-secondary" to="/items">Browse items</Link>
    </div>
  </main>
);

export default NotFoundPage;
