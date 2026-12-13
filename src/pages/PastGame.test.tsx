import { AxiosError } from "axios";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PastGame from "./PastGame";
import { getSession } from "../lib/sessions";
import { markPlayerPaid } from "../lib/players";
import { I18nProvider } from "../lib/i18n";
import type { Player, Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  getSession: vi.fn(),
}));

vi.mock("../lib/players", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/players")>()),
  markPlayerPaid: vi.fn(),
}));

function player(n: number, patch: Partial<Player> = {}): Player {
  return { id: n, documentId: `p${n}`, name: `Player ${n}`, paid: false, canceled: false, ...patch } as Partial<Player> as Player; // partial fixture
}

function makeSession(): Session {
  return {
    id: 1,
    documentId: "s1",
    title: "Friday",
    capacity: 10,
    isOpen: true,
    date: "2026-01-02T18:00:00.000Z",
    endDate: "2026-01-02T19:00:00.000Z",
    location: "Hall 1",
    players: [player(1), player(2, { paid: true }), player(3, { canceled: true })],
  } as Partial<Session> as Session; // partial fixture: only the fields this page reads
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <MemoryRouter initialEntries={["/past/s1"]}>
          <Routes>
            <Route path="/past/:id" element={<PastGame />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("PastGame", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getSession).mockResolvedValue(makeSession());
    vi.mocked(markPlayerPaid).mockReset();
  });

  it("marking a player paid asks for the phone and sends it", async () => {
    vi.mocked(markPlayerPaid).mockResolvedValue(player(1, { paid: true }));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: /mark paid/i }));
    await user.type(screen.getByLabelText("Phone number"), "771594729");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(markPlayerPaid).toHaveBeenCalledWith("p1", "771594729");
  });

  it("lists a player who stayed on the waitlist nowhere and offers no Mark paid for them", async () => {
    vi.mocked(getSession).mockResolvedValue({
      ...makeSession(),
      players: [player(1, { paid: true }), player(4, { waitlisted: true })],
    });
    renderPage();

    expect(await screen.findByText("1. Player 1")).toBeInTheDocument();
    expect(screen.queryByText(/Player 4/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark paid/i })).not.toBeInTheDocument();
  });

  it("lists a placed player who canceled as bailed but not one who left the queue", async () => {
    vi.mocked(getSession).mockResolvedValue({
      ...makeSession(),
      players: [player(1, { paid: true }), player(3, { canceled: true }), player(4, { canceled: true, waitlisted: true })],
    });
    renderPage();

    expect(await screen.findByText(/Wall of Shame/)).toBeInTheDocument();
    expect(screen.getByText(/Player 3/)).toBeInTheDocument();
    expect(screen.queryByText(/Player 4/)).not.toBeInTheDocument();
  });

  it("keeps the dialog open and shows the failure when marking paid fails", async () => {
    vi.mocked(markPlayerPaid).mockRejectedValue(new Error("network"));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: /mark paid/i }));
    await user.type(screen.getByLabelText("Phone number"), "771594729");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not mark as paid");
    expect(screen.getByRole("dialog", { name: "Confirm payment" })).toBeInTheDocument();
  });

  it("shows the page in Czech when that language is chosen", async () => {
    localStorage.setItem("language", "cs");
    renderPage();

    expect(await screen.findByText(/Zpět/)).toBeInTheDocument();
    expect(screen.getByText(/Lavička hanby/)).toBeInTheDocument();
  });
});

describe("PastGame load failures", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getSession).mockReset();
  });

  it("says the game doesn't exist for a 404", async () => {
    const response = { status: 404 } as AxiosError["response"]; // partial response
    vi.mocked(getSession).mockRejectedValue(new AxiosError("nope", undefined, undefined, undefined, response));
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("This game doesn't exist");
  });

  it("offers Retry for a network error and Retry refetches", async () => {
    vi.mocked(getSession).mockRejectedValueOnce(new Error("Network Error"));
    vi.mocked(getSession).mockResolvedValue(makeSession());
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't load");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("heading", { name: "Friday" })).toBeInTheDocument();
  });
});
