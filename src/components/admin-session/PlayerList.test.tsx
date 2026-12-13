import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PlayerList from "./PlayerList";
import { I18nProvider } from "../../lib/i18n";
import type { Player } from "../../types";

function makePlayer(id: number, name: string, canceled: boolean, waitlisted = false): Player {
  return {
    id,
    documentId: `doc-${id}`,
    name,
    phone: null,
    paid: false,
    canceled,
    waitlisted,
    createdAt: "2026-01-01T10:00:00.000Z",
  };
}

function renderList(players: Player[], onRemove = vi.fn()) {
  return render(
    <I18nProvider>
      <PlayerList
        players={players}
        capacity={10}
        isTogglingPaid={false}
        onTogglePaid={vi.fn()}
        onRemove={onRemove}
      />
    </I18nProvider>,
  );
}

describe("PlayerList", () => {
  it("lists the waitlist in queue order and does not count it against the capacity", () => {
    renderList([
      makePlayer(1, "Ana", false),
      { ...makePlayer(3, "Cid", false, true), createdAt: "2026-01-03T10:00:00.000Z" },
      { ...makePlayer(2, "Bob", false, true), createdAt: "2026-01-02T10:00:00.000Z" },
    ]);

    expect(screen.getByRole("heading", { name: "Players (1/10)" })).toBeInTheDocument();
    const queue = screen.getByRole("region", { name: "Waitlist (2)" });
    const rows = within(queue).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("1Bob");
    expect(rows[1]).toHaveTextContent("2Cid");
    expect(within(queue).getAllByRole("button", { name: "Remove" })).toHaveLength(2);
    expect(within(queue).queryByRole("button", { name: /paid/i })).not.toBeInTheDocument();
  });

  it("counts active players only and lists cancelled players apart", () => {
    renderList([
      makePlayer(1, "Ana", false),
      makePlayer(2, "Bob", false),
      makePlayer(3, "Cid", true),
    ]);

    expect(screen.getByRole("heading", { name: "Players (2/10)" })).toBeInTheDocument();
    const cancelled = screen.getByRole("region", { name: "Cancelled" });
    expect(within(cancelled).getByText("Cid")).toBeInTheDocument();
    expect(within(cancelled).queryByText("Ana")).not.toBeInTheDocument();
    expect(within(cancelled).queryByRole("button", { name: /paid/i })).not.toBeInTheDocument();
    expect(within(cancelled).getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });

  it("marks a cancelled player and removes it only after the dialog is confirmed", async () => {
    const onRemove = vi.fn();
    renderList([makePlayer(1, "Ana", false), makePlayer(3, "Cid", true)], onRemove);

    const cancelled = screen.getByRole("region", { name: "Cancelled" });
    expect(within(cancelled).getByText("cancelled")).toBeInTheDocument();
    await userEvent.click(within(cancelled).getByRole("button", { name: "Remove" }));
    expect(onRemove).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog", { name: "Remove player" });
    expect(dialog).toHaveTextContent("Remove Cid?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    expect(onRemove).toHaveBeenCalledWith("doc-3");
  });

  it("keeps the player when the dialog is cancelled", async () => {
    const onRemove = vi.fn();
    renderList([makePlayer(1, "Ana", false)], onRemove);

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("shows no Cancelled section when nobody cancelled", () => {
    renderList([makePlayer(1, "Ana", false)]);

    expect(screen.queryByText("Cancelled")).not.toBeInTheDocument();
  });
});
