import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../lib/i18n";
import type { Player } from "../../types";
import PlayerLists from "./PlayerLists";

function player(overrides: Partial<Player>): Player {
  return {
    id: 1, documentId: "d1", name: "Karel", paid: false, canceled: false,
    createdAt: "2026-05-01T10:00:00Z", ...overrides,
  };
}

function setup(active: Player[], canceled: Player[] = [], canReregister = true) {
  const handlers = { onMarkPaid: vi.fn(), onCancel: vi.fn(), onReregister: vi.fn() };
  render(
    <I18nProvider>
      <PlayerLists activePlayers={active} canceledPlayers={canceled} canReregister={canReregister} {...handlers} />
    </I18nProvider>,
  );
  return handlers;
}

beforeEach(() => localStorage.clear());

describe("PlayerLists", () => {
  it("opens the row menu and calls onCancel for that player", async () => {
    const handlers = setup([player({}), player({ id: 2, documentId: "d2", name: "Petr" })]);

    await userEvent.click(screen.getByRole("button", { name: "Actions for Petr" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Can't come" }));

    expect(handlers.onCancel).toHaveBeenCalledWith({ documentId: "d2", name: "Petr" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("calls onMarkPaid from the menu of an unpaid player", async () => {
    const handlers = setup([player({})]);

    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Mark paid" }));

    expect(handlers.onMarkPaid).toHaveBeenCalledWith({ documentId: "d1", name: "Karel" });
  });

  it("shows the paid mark and no Mark paid choice for a paid player", async () => {
    setup([player({ paid: true })]);

    expect(screen.getByText("Paid")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));

    expect(screen.queryByRole("menuitem", { name: "Mark paid" })).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Can't come" })).toBeInTheDocument();
  });

  it("closes the menu with Escape", async () => {
    setup([player({})]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("does not show the registration time", () => {
    setup([player({})]);
    expect(screen.queryByText(/2026|5\/1\/|1\. 5\./)).not.toBeInTheDocument();
  });

  it("lists cancelled players under the shame title and re-registers them", async () => {
    const handlers = setup([], [player({ canceled: true })]);

    expect(screen.getByText("Wall of Shame — bailed (1)")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Re-register" }));
    expect(handlers.onReregister).toHaveBeenCalledWith({ documentId: "d1", name: "Karel" });
  });

  it("hides Re-register when re-registering is not allowed", () => {
    setup([], [player({ canceled: true })], false);
    expect(screen.queryByRole("button", { name: "Re-register" })).not.toBeInTheDocument();
  });

  it("shows the empty message and no shame list when nobody registered", () => {
    setup([]);
    expect(screen.getByText("Be the first to register.")).toBeInTheDocument();
    expect(screen.queryByText(/Wall of Shame/)).not.toBeInTheDocument();
  });

  it("renders Czech text when the language is Czech", () => {
    localStorage.setItem("language", "cs");
    setup([player({ paid: true })], [player({ id: 2, documentId: "d2", canceled: true })]);

    const list = screen.getByRole("list", { name: "Hráči" });
    expect(within(list).getByText("Zaplaceno")).toBeInTheDocument();
    expect(screen.getByText("Lavička hanby — vycouvali (1)")).toBeInTheDocument();
  });
});
