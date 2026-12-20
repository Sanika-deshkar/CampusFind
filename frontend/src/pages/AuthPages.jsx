import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getApiErrorMessage } from "../lib/constants.js";
import { EyeIcon, EyeOffIcon } from "../components/Icons.jsx";
import { Alert, LoadingState } from "../components/UI.jsx";

const AuthPage = ({ mode }) => {
  const isRegister = mode === "register";
  const { user, isAuthenticated, isLoading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If the user is already signed in, send them straight to their workspace.
  if (isLoading) {
    return (
      <div className="auth-container">
        <LoadingState label="Checking your session…" />
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  const getSafeDestination = (signedInUser) => {
    const defaultHome = signedInUser.role === "admin" ? "/admin" : "/dashboard";
    const from = location.state?.from;
    if (!from?.pathname) return defaultHome;

    // Prevent a student from being redirected back into an admin-only URL.
    if (from.pathname.startsWith("/admin") && signedInUser.role !== "admin") {
      return defaultHome;
    }
    return `${from.pathname}${from.search || ""}${from.hash || ""}`;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (isRegister && !trimmedName) {
      setError("Please enter your full name.");
      return;
    }
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (isRegister && password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const signedInUser = isRegister
        ? await register(trimmedName, trimmedEmail, password)
        : await login(trimmedEmail, password);
      navigate(getSafeDestination(signedInUser), { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-container">
      <div className="panel panel-lg">
        <p className="eyebrow">CampusFind Account</p>
        <h1 style={{ fontSize: "1.75rem", marginBottom: "8px" }}>
          {isRegister ? "Create your account" : "Welcome back"}
        </h1>
        <p className="muted-copy" style={{ marginBottom: "22px" }}>
          {isRegister
            ? "Join CampusFind to report lost or found belongings and track your claims."
            : "Sign in to access your dashboard, reports, and claims."}
        </p>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

          {isRegister && (
            <label className="field-label">
              Full name
              <input
                autoComplete="name"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g., Priya Sharma"
                required
                type="text"
                value={name}
              />
            </label>
          )}

          <label className="field-label">
            Email address
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@campus.edu"
              required
              type="email"
              value={email}
            />
          </label>

          <label className="field-label">
            Password
            <div className="password-wrap">
              <input
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={isRegister ? 6 : undefined}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegister ? "At least 6 characters" : "Enter your password"}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="icon-button password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                type="button"
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </label>

          {isRegister && (
            <label className="field-label">
              Confirm password
              <input
                autoComplete="new-password"
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your password"
                required
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
              />
            </label>
          )}

          <button className="btn btn-primary btn-lg btn-block" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="form-switch">
          {isRegister ? "Already have an account?" : "New to CampusFind?"}{" "}
          <Link className="text-link" to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </section>
  );
};

export default AuthPage;
