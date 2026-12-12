import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminPlayers from "./AdminPlayers";
import { I18nProvider } from "../lib/i18n";
import { listSessions } from "../lib/sessions";
import type { Player, Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  listSessions: vi.fn(),
}));

function player(id: number, name: string, extra: Partial<Player> = {}): Player {
  return {
    id,
    documentId: `p${id}`,
    name,
    paid: true,
    canceled: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...extra,
  };
}

function session(id: number, date: string, players: Player[]): Session {
  return { id, documentId: `s${id}`, title: `Game ${id}`, date, capacity: 10, isOpen: true, createdAt: date, players };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <I18nProvider>
          <AdminPlayers />
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const names = () =>
  screen.getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[0].textContent);

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.mocked(listSessions).mockResolvedValue([
    session(1, "2020-01-01T18:00:00.000Z", [player(1, "Ana"), player(2, "Bob"), player(3, "Cyril")]),
    session(2, "2020-02-01T18:00:00.000Z", [player(4, "Bob"), player(5, "Cyril", { canceled: true })]),
  ]);
});

describe("AdminPlayers", () => {
  it("renders one row per player, most games first", async () => {
    renderPage();
    await screen.findByRole("table");
    expect(names()).toEqual(["Bob", "Ana", "Cyril"]);
  });

  it("sorts by a column and flips the direction on a second click", async () => {
    renderPage();
    await screen.findByRole("table");
    await userEvent.click(screen.getByRole("button", { name: "Canceled" }));
    expect(names()[0]).toBe("Cyril");
    expect(screen.getByRole("columnheader", { name: /Canceled/ })).toHaveAttribute("aria-sort", "descending");
    await userEvent.click(screen.getByRole("button", { name: "Canceled" }));
    expect(screen.getByRole("columnheader", { name: /Canceled/ })).toHaveAttribute("aria-sort", "ascending");
    expect(names()[2]).toBe("Cyril");
  });

  it("shows an empty message when nobody has played yet", async () => {
    vi.mocked(listSessions).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("No past games yet.")).toBeInTheDocument();
  });

  it("shows an alert, not the empty message, when loading fails", async () => {
    vi.mocked(listSessions).mockRejectedValue(new Error("down"));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the players");
    expect(screen.queryByText("No past games yet.")).not.toBeInTheDocument();
  });

  it("shows Czech headings", async () => {
    localStorage.setItem("language", "cs");
    renderPage();
    expect(await screen.findByRole("button", { name: "Zápasy" })).toBeInTheDocument();
  });
});
