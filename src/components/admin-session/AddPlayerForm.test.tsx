import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AddPlayerForm from "./AddPlayerForm";
import { I18nProvider } from "../../lib/i18n";
import { registerPlayer } from "../../lib/players";
import type { Player, Session } from "../../types";

vi.mock("../../lib/players", () => ({ registerPlayer: vi.fn() }));

function player(patch: Partial<Player>): Player {
  return { id: 1, documentId: "p", name: "P", paid: false, canceled: false, createdAt: "2026-01-01T00:00:00.000Z", ...patch };
}

function sessionWith(patch: Partial<Session> = {}) {
  return { documentId: "s1", capacity: 2, isOpen: true, players: [], ...patch } as Partial<Session> as Session; // partial fixture
}

function renderForm(session: Session) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <I18nProvider><AddPlayerForm session={session} /></I18nProvider>
    </QueryClientProvider>,
  );
}

async function fill(name: string, phone: string) {
  await userEvent.type(screen.getByLabelText("Name"), name);
  await userEvent.type(screen.getByLabelText("Phone (9 digits)"), phone);
  await userEvent.click(screen.getByRole("button", { name: "Add player" }));
}

describe("AddPlayerForm", () => {
  beforeEach(() => vi.resetAllMocks());

  it("registers the player in the session without asking for the waitlist, then clears the form", async () => {
    vi.mocked(registerPlayer).mockResolvedValue(player({}));
    renderForm(sessionWith());

    await fill("Alex", "771594729");

    expect(registerPlayer).toHaveBeenCalledWith("s1", { name: "Alex", phone: "771594729" });
    expect(await screen.findByRole("status")).toHaveTextContent("Alex added");
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Phone (9 digits)")).toHaveValue("");
  });

  it("shows the server's message and keeps what was typed", async () => {
    vi.mocked(registerPlayer).mockRejectedValue(
      Object.assign(new Error("Request failed with status code 400"), {
        isAxiosError: true,
        response: { data: { error: { message: "A player with this name is already registered" } } },
      }),
    );
    renderForm(sessionWith());

    await fill("Alex", "771594729");

    expect(await screen.findByRole("alert")).toHaveTextContent("A player with this name is already registered");
    expect(screen.getByLabelText("Name")).toHaveValue("Alex");
    expect(screen.getByLabelText("Phone (9 digits)")).toHaveValue("771594729");
  });

  it("asks for a name and a 9-digit phone before calling the server", async () => {
    renderForm(sessionWith());

    await userEvent.click(screen.getByRole("button", { name: "Add player" }));
    expect(screen.getByText("Enter a name")).toBeInTheDocument();

    await fill("Alex", "123");
    expect(screen.getByText("Phone must be exactly 9 digits")).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it("explains and disables the form for a closed session", () => {
    renderForm(sessionWith({ isOpen: false }));

    expect(screen.getByText(/Reopen the session/)).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add player" })).toBeDisabled();
  });

  it("explains and disables the form when the places are taken, counting only placed players", () => {
    renderForm(sessionWith({
      players: [player({ id: 1 }), player({ id: 2 }), player({ id: 3, canceled: true }), player({ id: 4, waitlisted: true })],
    }));

    expect(screen.getByText(/2 of 2 places are taken/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add player" })).toBeDisabled();
  });

  it("stays enabled while a place is free even if cancelled and queued players exist", () => {
    renderForm(sessionWith({
      players: [player({ id: 1 }), player({ id: 3, canceled: true }), player({ id: 4, waitlisted: true })],
    }));

    expect(screen.getByRole("button", { name: "Add player" })).toBeEnabled();
  });
});
