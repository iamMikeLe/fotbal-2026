import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./Home";
import { listSessions } from "../lib/sessions";
import { I18nProvider } from "../lib/i18n";
import type { Player, Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  listSessions: vi.fn(),
}));

const hour = 3600_000;
const iso = (offset: number) => new Date(Date.now() + offset).toISOString();

function player(n: number): Player {
  return { id: n, documentId: `p${n}`, name: `Player ${n}`, paid: false, canceled: false } as Partial<Player> as Player; // partial fixture
}

function makeSession(patch: Partial<Session>): Session {
  return {
    id: 1,
    documentId: "s1",
    title: "Friday",
    capacity: 4,
    isOpen: true,
    date: iso(24 * hour),
    endDate: iso(25 * hour),
    location: "https://maps.example.com/hall",
    players: [player(1)],
    ...patch,
  } as Partial<Session> as Session; // partial fixture: only the fields Home reads
}

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("Home next-game card", () => {
  beforeEach(() => localStorage.clear());

  it("links to the session, keeps the map link separate and shows places left", async () => {
    vi.mocked(listSessions).mockResolvedValue([makeSession({})]);
    renderHome();

    const link = await screen.findByRole("link", { name: /Friday/ });
    expect(link).toHaveAttribute("href", "/s/s1");
    const map = screen.getByRole("link", { name: /maps\.example\.com/ });
    expect(map).toHaveAttribute("href", "https://maps.example.com/hall");
    expect(screen.getByText("3 places left")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /1 \/ 4/ })).toBeInTheDocument();
  });

  it("does not count queued players as taken places", async () => {
    vi.mocked(listSessions).mockResolvedValue([
      makeSession({ players: [player(1), { ...player(2), waitlisted: true }] }),
    ]);
    renderHome();

    expect(await screen.findByText("3 places left")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /1 \/ 4/ })).toBeInTheDocument();
  });

  it("says registration is closed and shows no places left", async () => {
    vi.mocked(listSessions).mockResolvedValue([makeSession({ isOpen: false })]);
    renderHome();

    expect(await screen.findByText("Registration closed")).toBeInTheDocument();
    expect(screen.queryByText(/places? left/)).not.toBeInTheDocument();
  });

  it("shows the page text in Czech when Czech is chosen", async () => {
    localStorage.setItem("language", "cs");
    vi.mocked(listSessions).mockResolvedValue([makeSession({})]);
    renderHome();

    expect(await screen.findByText("Další zápas")).toBeInTheDocument();
    expect(screen.getByText("Zbývají 3 místa")).toBeInTheDocument();
    expect(screen.getByText("Otevřeno")).toBeInTheDocument();
    // Czech dates are numeric ("13. 12."), not English month names
    expect(screen.queryByText(/[A-Z][a-z]{2} \d+ [A-Z][a-z]{2}/)).not.toBeInTheDocument();
  });
});

describe("Home load failure", () => {
  beforeEach(() => localStorage.clear());

  it("shows the error state, not the empty list text, and Retry refetches", async () => {
    vi.mocked(listSessions).mockReset();
    vi.mocked(listSessions).mockRejectedValueOnce(new Error("Network Error"));
    vi.mocked(listSessions).mockResolvedValue([makeSession({})]);
    renderHome();

    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't load");
    expect(screen.queryByText("No past sessions yet.")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("link", { name: /Friday/ })).toBeInTheDocument();
    expect(listSessions).toHaveBeenCalledTimes(2);
  });
});
