import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import SessionRow from "./SessionRow";
import { I18nProvider } from "../../lib/i18n";
import type { Player, Session } from "../../types";

function makePlayer(id: number, paid: boolean, canceled = false): Player {
  return {
    id,
    documentId: `p-${id}`,
    name: `Player ${id}`,
    paid,
    canceled,
    createdAt: "2026-01-01T10:00:00.000Z",
  };
}

function makeSession(overrides: Partial<Session>): Session {
  return {
    id: 1,
    documentId: "s-1",
    title: "Thursday game",
    capacity: 3,
    isOpen: true,
    createdAt: "2026-01-01T10:00:00.000Z",
    players: [],
    ...overrides,
  };
}

function renderRow(session: Session) {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <SessionRow session={session} link="https://example.com/s/s-1" onDelete={vi.fn()} />
      </I18nProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  Reflect.deleteProperty(navigator, "share");
});

describe("SessionRow", () => {
  it("shows a full session as Full with its players and unpaid count", () => {
    renderRow(
      makeSession({
        players: [makePlayer(1, true), makePlayer(2, false), makePlayer(3, false), makePlayer(4, false, true)],
      }),
    );

    expect(screen.getByRole("link", { name: "Thursday game" })).toHaveAttribute("href", "/admin/s/s-1");
    expect(screen.getByText("Full")).toBeInTheDocument();
    expect(screen.getByText("3/3 players")).toBeInTheDocument();
    expect(screen.getByText("2 unpaid")).toBeInTheDocument();
  });

  it("shows Open or Closed when the session has room", () => {
    const { unmount } = renderRow(makeSession({ players: [makePlayer(1, true)] }));
    expect(screen.getByText("Open")).toBeInTheDocument();
    expect(screen.getByText("1/3 players")).toBeInTheDocument();
    unmount();

    renderRow(makeSession({ isOpen: false }));
    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.getByText("0 unpaid")).toBeInTheDocument();
  });

  it("keeps Copy link and adds Share when the browser can share", () => {
    const { unmount } = renderRow(makeSession({}));
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
    unmount();

    Object.defineProperty(navigator, "share", { value: vi.fn(), configurable: true });
    renderRow(makeSession({}));
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
  });
});
