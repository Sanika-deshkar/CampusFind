import { useState } from "react";
import { MemoryRouter } from "react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ItemCard, Modal, Pagination, getOwnerId } from "../components/UI.jsx";

describe("UI helpers and components", () => {
  it("extracts owner ID from both string and populated object", () => {
    expect(getOwnerId("abc123")).toBe("abc123");
    expect(getOwnerId({ _id: "obj456", name: "Alice" })).toBe("obj456");
    expect(getOwnerId(null)).toBeNull();
  });

  it("shows Claim button on open found item for non-owner student and hides for owner/admin", () => {
    const item = {
      _id: "i1",
      type: "found",
      status: "open",
      category: "Electronics",
      title: "USB Drive",
      location: "Library",
      owner: { _id: "owner-1" },
      createdAt: "2026-12-01T00:00:00.000Z"
    };

    const { rerender } = render(
      <MemoryRouter>
        <ItemCard currentUser={{ id: "student-2", role: "student" }} item={item} />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: /Claim this item/i })).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ItemCard currentUser={{ id: "owner-1", role: "student" }} item={item} />
      </MemoryRouter>
    );
    expect(screen.queryByRole("link", { name: /Claim this item/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Your report/i)).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ItemCard currentUser={{ id: "admin-1", role: "admin" }} item={item} />
      </MemoryRouter>
    );
    expect(screen.queryByRole("link", { name: /Claim this item/i })).not.toBeInTheDocument();
  });

  it("uses unique modal title IDs, closes on Escape, and restores trigger focus", async () => {
    const user = userEvent.setup();
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button onClick={() => setOpen(true)} type="button">
            Open modal
          </button>
          <Modal isOpen={open} onClose={() => setOpen(false)} title="Test dialog">
            <button type="button">Inside action</button>
          </Modal>
        </div>
      );
    };

    render(<Demo />);
    const trigger = screen.getByRole("button", { name: "Open modal" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Test dialog" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.getAttribute("aria-labelledby")).not.toBe("modal-title");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("handles Pagination clicks and disabled boundaries", async () => {
    const user = userEvent.setup();
    const visited = [];
    render(<Pagination onPageChange={(p) => visited.push(p)} page={1} totalPages={3} />);

    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(visited).toEqual([2]);
  });
});
