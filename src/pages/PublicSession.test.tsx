import { AxiosError } from "axios";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PublicSession from "./PublicSession";
import { getSession } from "../lib/sessions";
import { cancelPlayer, registerPlayer } from "../lib/players";
import { I18nProvider } from "../lib/i18n";
import type { Player, Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  getSession: vi.fn(),
}));

vi.mock("../lib/players", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/players")>()),
  registerPlayer: vi.fn(),
  cancelPlayer: vi.fn(),
}));

const hour = 3600_000;
const iso = (offset: number) => new Date(Date.now() + offset).toISOString();

function player(n: number): Player {
  return { id: n, documentId: `p${n}`, name: `Player ${n}`, paid: false, canceled: false, waitlisted: false, createdAt: `2026-05-01T10:0${n}:00Z` } as Partial<Player> as Player; // partial fixture
}

function makeSession(patch: Partial<Session>): Session {
  return {
    id: 1,
    documentId: "s1",
    title: "Friday",
    capacity: 2,
    isOpen: true,
    date: iso(24 * hour),
    endDate: iso(25 * hour),
    location: "Hall 1",
    players: [],
    ...patch,
  } as Partial<Session> as Session; // partial fixture: only the fields this page reads
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <MemoryRouter initialEntries={["/s/s1"]}>
          <Routes>
            <Route path="/s/:id" element={<PublicSession />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("PublicSession states", () => {
  beforeEach(() => localStorage.clear());

  it("falls back to Game in the title when the session title is blank", async () => {
    vi.mocked(getSession).mockResolvedValue(makeSession({ title: "  " }));
    renderPage();
    await screen.findByText("Hall 1");
    expect(document.title).toBe("Game · Fotbal planner");
  });

  it("sets the document title to the session title", async () => {
    vi.mocked(getSession).mockResolvedValue(makeSession({ title: "Friday night" }));
    renderPage();
    await screen.findByText("Hall 1");
    expect(document.title).toBe("Friday night · Fotbal planner");
  });

  it("says a full session is full and offers the waitlist instead of registration", async () => {
    vi.mocked(getSession).mockResolvedValue(makeSession({ players: [player(1), player(2)] }));
    renderPage();

    expect(await screen.findByText(/This session is full/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Register" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join the waitlist" })).toBeInTheDocument();
  });

  it("lists waitlisted players in a queue with positions and does not count them as taken", async () => {
    vi.mocked(getSession).mockResolvedValue(makeSession({
      players: [player(1), player(2), { ...player(4), waitlisted: true }, { ...player(3), waitlisted: true }],
    }));
    renderPage();

    const queue = await screen.findByRole("list", { name: "Waitlist" });
    const rows = within(queue).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("1Player 3");
    expect(rows[1]).toHaveTextContent("2Player 4");
    expect(within(screen.getByRole("list", { name: "Players" })).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Players (2)")).toBeInTheDocument();
    expect(screen.getByText("/ 2 registered")).toBeInTheDocument();
  });

  it("joins the waitlist of a full session and tells the player their queue position", async () => {
    const user = userEvent.setup();
    const created = { ...player(9), waitlisted: true };
    vi.mocked(registerPlayer).mockResolvedValue(created);
    vi.mocked(getSession)
      .mockResolvedValueOnce(makeSession({ players: [player(1), player(2)] }))
      .mockResolvedValue(makeSession({ players: [player(1), player(2), created] }));
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Join the waitlist" }));
    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getAllByRole("button", { name: "Join the waitlist" }).at(-1)!);

    expect(await screen.findByText("You're on the waitlist, number 1")).toBeInTheDocument();
    expect(registerPlayer).toHaveBeenCalledWith("s1", { name: "Alex", phone: "123456789", waitlist: true });
  });

  it("lets a remembered waitlisted player leave the queue with the saved phone", async () => {
    const user = userEvent.setup();
    localStorage.setItem("rememberedPlayer", JSON.stringify({ name: "Player 3", phone: "123456789", playerIds: ["p3"] }));
    vi.mocked(cancelPlayer).mockResolvedValue({ ...player(3), canceled: true });
    vi.mocked(getSession).mockResolvedValue(makeSession({
      players: [player(1), player(2), { ...player(3), waitlisted: true }],
    }));
    renderPage();

    const queue = await screen.findByRole("list", { name: "Waitlist" });
    expect(within(queue).getByText("Player 3").closest("li")).toHaveTextContent("You");
    await user.click(within(queue).getByRole("button", { name: "Actions for Player 3" }));
    await user.click(screen.getByRole("button", { name: "Leave the waitlist" }));
    const dialog = screen.getByRole("dialog", { name: "Leave the waitlist?" });
    expect(within(dialog).getByLabelText(/phone/i)).toHaveValue("123456789");
    await user.click(within(dialog).getByRole("button", { name: "Leave the waitlist" }));

    expect(cancelPlayer).toHaveBeenCalledWith("p3", "123456789");
  });

  it("lists a placed player who canceled as bailed but not one who left the queue", async () => {
    vi.mocked(getSession).mockResolvedValue(makeSession({
      players: [player(1), { ...player(3), canceled: true }, { ...player(4), canceled: true, waitlisted: true }],
    }));
    renderPage();

    expect(await screen.findByText(/Wall of Shame/)).toBeInTheDocument();
    expect(screen.getByText(/Player 3/)).toBeInTheDocument();
    expect(screen.queryByText(/Player 4/)).not.toBeInTheDocument();
  });

  it("offers no registration for an open session that is already over", async () => {
    vi.mocked(getSession).mockResolvedValue(
      makeSession({ date: iso(-5 * hour), endDate: iso(-4 * hour), isOpen: true }),
    );
    renderPage();

    expect(await screen.findByText(/This game is over/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /register/i })).not.toBeInTheDocument();
  });

  it("offers registration for an open session with free places", async () => {
    vi.mocked(getSession).mockResolvedValue(makeSession({ players: [player(1)] }));
    renderPage();

    expect(await screen.findByRole("button", { name: /register/i })).toBeInTheDocument();
  });

  it("tells a new player their position in the refreshed roster", async () => {
    const user = userEvent.setup();
    const created = player(9);
    vi.mocked(registerPlayer).mockResolvedValue(created);
    vi.mocked(getSession)
      .mockResolvedValueOnce(makeSession({ capacity: 5, players: [player(1), player(2)] }))
      .mockResolvedValue(makeSession({ capacity: 5, players: [player(1), created, player(2)] }));
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Register" }));
    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getAllByRole("button", { name: "Register" }).at(-1)!);

    expect(await screen.findByText("You're in, number 2")).toBeInTheDocument();
  });

  it("always asks to queue, so a session that filled meanwhile waitlists instead of failing", async () => {
    const user = userEvent.setup();
    vi.mocked(registerPlayer).mockResolvedValue(player(9));
    vi.mocked(getSession).mockResolvedValue(makeSession({ capacity: 5, players: [player(1)] }));
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Register" }));
    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getAllByRole("button", { name: "Register" }).at(-1)!);

    expect(registerPlayer).toHaveBeenCalledWith("s1", { name: "Alex", phone: "123456789", waitlist: true });
  });

  it("saves the player after registering and pre-fills the form on the next visit", async () => {
    const user = userEvent.setup();
    const created = player(9);
    vi.mocked(registerPlayer).mockResolvedValue(created);
    vi.mocked(getSession).mockResolvedValue(makeSession({ capacity: 5, players: [created] }));
    const first = renderPage();

    await user.click(await screen.findByRole("button", { name: "Register" }));
    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getAllByRole("button", { name: "Register" }).at(-1)!);
    await screen.findByText(/You're in/);
    first.unmount();

    renderPage();
    await user.click(await screen.findByRole("button", { name: "Register" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Alex");
    expect(screen.getByLabelText("Phone number")).toHaveValue("123456789");
  });

  it("highlights the remembered player's row and forgets them on \"Not you?\"", async () => {
    const user = userEvent.setup();
    localStorage.setItem("rememberedPlayer", JSON.stringify({ name: "Player 2", phone: "123456789", playerIds: ["p2"] }));
    vi.mocked(getSession).mockResolvedValue(makeSession({ capacity: 5, players: [player(1), player(2)] }));
    renderPage();

    const row = async () => within(await screen.findByRole("list", { name: "Players" })).getByText("Player 2").closest("li");
    expect(await row()).toHaveTextContent("You");
    await user.click(screen.getByRole("button", { name: "Not you?" }));

    expect(await row()).not.toHaveTextContent("You");
    expect(localStorage.getItem("rememberedPlayer")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("does not mark a row with the saved name that was registered elsewhere", async () => {
    localStorage.setItem("rememberedPlayer", JSON.stringify({ name: "Player 2", phone: "123456789", playerIds: ["other"] }));
    vi.mocked(getSession).mockResolvedValue(makeSession({ capacity: 5, players: [player(1), player(2)] }));
    renderPage();

    const list = await screen.findByRole("list", { name: "Players" });
    expect(within(list).getByText("Player 2").closest("li")).not.toHaveTextContent("You");
  });
});

describe("PublicSession load failures", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getSession).mockReset();
  });

  it("titles a missing game after the error, not undefined", async () => {
    const response = { status: 404 } as AxiosError["response"]; // partial response
    vi.mocked(getSession).mockRejectedValue(new AxiosError("nope", undefined, undefined, undefined, response));
    renderPage();
    await screen.findByText("This game doesn't exist");
    expect(document.title).toBe("This game doesn't exist · Fotbal planner");
  });

  it("says the game doesn't exist for a 404, without Retry", async () => {
    const response = { status: 404 } as AxiosError["response"]; // partial response
    vi.mocked(getSession).mockRejectedValue(new AxiosError("nope", undefined, undefined, undefined, response));
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("This game doesn't exist");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("offers Retry for a network error and Retry refetches", async () => {
    vi.mocked(getSession).mockRejectedValueOnce(new Error("Network Error"));
    vi.mocked(getSession).mockResolvedValue(makeSession({}));
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't load");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("heading", { name: "Friday" })).toBeInTheDocument();
  });
});
