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

function setup(active: Player[], canceled: Player[] = [], canReregister = true, myPlayerIds?: string[], waitlisted: Player[] = []) {
  const handlers = { onMarkPaid: vi.fn(), onCancel: vi.fn(), onReregister: vi.fn() };
  render(
    <I18nProvider>
      <PlayerLists activePlayers={active} canceledPlayers={canceled} waitlistedPlayers={waitlisted} canReregister={canReregister} myPlayerIds={myPlayerIds} {...handlers} />
    </I18nProvider>,
  );
  return handlers;
}

beforeEach(() => localStorage.clear());

describe("PlayerLists", () => {
  it("opens the row menu and calls onCancel for that player", async () => {
    const handlers = setup([player({}), player({ id: 2, documentId: "d2", name: "Petr" })]);

    await userEvent.click(screen.getByRole("button", { name: "Actions for Petr" }));
    await userEvent.click(screen.getByRole("button", { name: "Can't come" }));

    expect(handlers.onCancel).toHaveBeenCalledWith({ documentId: "d2", name: "Petr" });
    expect(screen.queryByRole("group", { name: /Actions for/ })).not.toBeInTheDocument();
  });

  it("calls onMarkPaid from the menu of an unpaid player", async () => {
    const handlers = setup([player({})]);

    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.click(screen.getByRole("button", { name: "Mark paid" }));

    expect(handlers.onMarkPaid).toHaveBeenCalledWith({ documentId: "d1", name: "Karel" });
  });

  it("shows the paid mark and no Mark paid choice for a paid player", async () => {
    setup([player({ paid: true })]);

    expect(screen.getByText("Paid")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));

    expect(screen.queryByRole("button", { name: "Mark paid" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Can't come" })).toBeInTheDocument();
  });

  it("closes the menu with Escape", async () => {
    setup([player({})]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: /Actions for/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions for Karel" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Actions for Karel" })).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the menu on a click outside it", async () => {
    setup([player({})]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.click(document.body);
    expect(screen.queryByRole("group", { name: /Actions for/ })).not.toBeInTheDocument();
  });

  it("closes the menu when focus leaves it", async () => {
    setup([player({}), player({ id: 2, documentId: "d2", name: "Petr" })]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.queryByRole("group", { name: /Actions for/ })).not.toBeInTheDocument();
  });

  it("returns focus to the row button when an action is chosen", async () => {
    setup([player({})]);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Karel" }));
    await userEvent.click(screen.getByRole("button", { name: "Mark paid" }));
    expect(screen.getByRole("button", { name: "Actions for Karel" })).toHaveFocus();
  });

  it("does not show the registration time", () => {
    setup([player({})]);
    expect(screen.queryByText(/2026|5\/1\/|1\. 5\./)).not.toBeInTheDocument();
  });

  it("lists cancelled players under the shame title and re-registers them", async () => {
    const handlers = setup([], [player({ canceled: true })]);

    expect(screen.getByText("Wall of Shame — bailed (1)")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Re-register Karel" }));
    expect(handlers.onReregister).toHaveBeenCalledWith({ documentId: "d1", name: "Karel" });
  });

  it("hides Re-register when re-registering is not allowed", () => {
    setup([], [player({ canceled: true })], false);
    expect(screen.queryByRole("button", { name: "Re-register Karel" })).not.toBeInTheDocument();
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

  it("marks the remembered player's row and gives it \"It's me\" actions", async () => {
    const handlers = setup([player({}), player({ id: 2, documentId: "d2", name: "Petr" })], [], true, ["d2"]);

    expect(screen.getByText("Petr").closest("li")).toHaveTextContent("You");
    expect(screen.getByText("Karel").closest("li")).not.toHaveTextContent("You");

    await userEvent.click(screen.getByRole("button", { name: "Actions for Petr" }));
    expect(screen.queryByRole("button", { name: "Mark paid" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "I paid" }));
    expect(handlers.onMarkPaid).toHaveBeenCalledWith({ documentId: "d2", name: "Petr" });

    await userEvent.click(screen.getByRole("button", { name: "Actions for Petr" }));
    await userEvent.click(screen.getByRole("button", { name: "I can't come" }));
    expect(handlers.onCancel).toHaveBeenCalledWith({ documentId: "d2", name: "Petr" });
  });

  it("does not mark a row with the same name that was not registered from this device", () => {
    setup([player({ documentId: "d1", name: "Petr" }), player({ id: 2, documentId: "d2", name: "Petr" })], [], true, ["d2"]);

    const rows = screen.getAllByText("Petr").map((node) => node.closest("li"));
    expect(rows[0]).not.toHaveTextContent("You");
    expect(rows[1]).toHaveTextContent("You");
  });

  it("shows the waitlist after the roster with positions and a leave action", async () => {
    const handlers = setup(
      [player({})],
      [],
      true,
      ["d3"],
      [player({ id: 2, documentId: "d2", name: "Petr", waitlisted: true }), player({ id: 3, documentId: "d3", name: "Jana", waitlisted: true })],
    );

    expect(screen.getByText("Waitlist (2)")).toBeInTheDocument();
    const queue = screen.getByRole("list", { name: "Waitlist" });
    const rows = within(queue).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("1Petr");
    expect(rows[1]).toHaveTextContent("2Jana");
    expect(rows[1]).toHaveTextContent("You");

    await userEvent.click(screen.getByRole("button", { name: "Actions for Jana" }));
    expect(screen.queryByRole("button", { name: /paid/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Leave the waitlist" }));
    expect(handlers.onCancel).toHaveBeenCalledWith({ documentId: "d3", name: "Jana" });
  });

  it("has no waitlist section when nobody is queued", () => {
    setup([player({})]);

    expect(screen.queryByText(/Waitlist/)).not.toBeInTheDocument();
  });
});
