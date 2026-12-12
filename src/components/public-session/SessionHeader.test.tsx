import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SessionHeader from "./SessionHeader";
import { I18nProvider } from "../../lib/i18n";
import type { Session } from "../../types";

const session: Session = {
  id: 1,
  documentId: "s-1",
  title: "Fotbal",
  date: "2026-12-11T17:00:00.000Z",
  capacity: 10,
  isOpen: true,
  createdAt: "2026-01-01T10:00:00.000Z",
  players: [],
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "share");
});

function renderHeader(state: "open" | "over") {
  Object.defineProperty(navigator, "share", { value: vi.fn(), configurable: true });
  render(
    <I18nProvider>
      <SessionHeader session={session} taken={0} state={state} />
    </I18nProvider>,
  );
}

describe("SessionHeader", () => {
  it("offers Share for an open game", () => {
    renderHeader("open");

    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
  });

  it("does not offer Share once the game is over", () => {
    renderHeader("over");

    expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
  });
});
