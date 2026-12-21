import { MemoryRouter } from "react-router";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext.jsx";
import BrowseItemsPage from "../pages/BrowseItemsPage.jsx";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BrowseItemsPage", () => {
  it("loads paginated items from API and displays claim button for open found items", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            _id: "item-1",
            type: "found",
            status: "open",
            category: "Electronics",
            title: "Black Wireless Headphones",
            description: "Found near library.",
            location: "Library entrance",
            owner: "owner-1",
            createdAt: "2026-12-10T00:00:00.000Z"
          }
        ],
        pagination: { page: 1, limit: 9, total: 1, totalPages: 1 }
      })
    });

    render(
      <MemoryRouter initialEntries={["/items"]}>
        <AuthProvider>
          <BrowseItemsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Black Wireless Headphones")).toBeInTheDocument();
    expect(screen.getByText(/1 report found/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Claim this item/i })).toBeInTheDocument();
  });

  it("shows an error alert when the API request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: { message: "Server unavailable" } })
    });

    render(
      <MemoryRouter initialEntries={["/items"]}>
        <AuthProvider>
          <BrowseItemsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Server unavailable");
  });
});
