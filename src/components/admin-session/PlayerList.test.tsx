import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PlayerList from "./PlayerList";
import type { Player } from "../../types";

function makePlayer(id: number, name: string, canceled: boolean): Player {
  return {
    id,
    documentId: `doc-${id}`,
    name,
    phone: null,
    paid: false,
    canceled,
    createdAt: "2026-01-01T10:00:00.000Z",
  };
}

function renderList(players: Player[], onRemove = vi.fn()) {
  return render(
    <PlayerList
      players={players}
      capacity={10}
      isTogglingPaid={false}
      onTogglePaid={vi.fn()}
      onRemove={onRemove}
    />,
  );
}

describe("PlayerList", () => {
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

  it("marks a cancelled player and removes it after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const onRemove = vi.fn();
    renderList([makePlayer(1, "Ana", false), makePlayer(3, "Cid", true)], onRemove);

    const cancelled = screen.getByRole("region", { name: "Cancelled" });
    expect(within(cancelled).getByText("cancelled")).toBeInTheDocument();
    await userEvent.click(within(cancelled).getByRole("button", { name: "Remove" }));

    expect(onRemove).toHaveBeenCalledWith("doc-3");
  });

  it("shows no Cancelled section when nobody cancelled", () => {
    renderList([makePlayer(1, "Ana", false)]);

    expect(screen.queryByText("Cancelled")).not.toBeInTheDocument();
  });
});
