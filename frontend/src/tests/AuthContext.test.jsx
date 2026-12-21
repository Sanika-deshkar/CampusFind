import { MemoryRouter, Route, Routes } from "react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import { TOKEN_STORAGE_KEY } from "../lib/api.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const renderProtected = (requireAdmin = false) =>
  render(
    <MemoryRouter initialEntries={["/protected"]}>
      <AuthProvider>
        <Routes>
          <Route element={<div>Login Screen</div>} path="/login" />
          <Route element={<ProtectedRoute requireAdmin={requireAdmin} />}>
            <Route element={<div>Secret Workspace</div>} path="/protected" />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

describe("AuthContext and ProtectedRoute", () => {
  it("redirects guests to /login", async () => {
    renderProtected();
    expect(await screen.findByText("Login Screen")).toBeInTheDocument();
  });

  it("restores student session and blocks admin-only routes with 403 UI", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "valid-token");
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: "u1", name: "Priya", email: "priya@campus.edu", role: "student" }
      })
    });

    renderProtected(true);
    expect(await screen.findByText(/Admin access required/i)).toBeInTheDocument();
  });

  it("clears token and redirects to /login on 401 from /auth/me", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "expired-token");
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: "Invalid or expired token" } })
    });

    renderProtected();
    expect(await screen.findByText("Login Screen")).toBeInTheDocument();
    await waitFor(() => {
      expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    });
  });

  it("shows connection retry UI without deleting token on network error", async () => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "good-token");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline"));

    renderProtected();
    expect(await screen.findByText(/Unable to verify your session/i)).toBeInTheDocument();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("good-token");
  });
});
