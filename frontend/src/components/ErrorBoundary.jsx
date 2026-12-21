import { Component } from "react";
import { Link } from "react-router";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Unhandled UI error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="status-screen">
          <span className="status-code">Unexpected Error</span>
          <h1>Something went wrong</h1>
          <p>An unexpected display error occurred. Try reloading the page or returning home.</p>
          <div className="button-group justify-center">
            <button
              className="btn btn-primary"
              onClick={() => window.location.reload()}
              type="button"
            >
              Reload page
            </button>
            <Link
              className="btn btn-secondary"
              onClick={() => this.setState({ hasError: false })}
              to="/"
            >
              Return home
            </Link>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
