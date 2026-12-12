import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminDebts from "./AdminDebts";
import { I18nProvider } from "../lib/i18n";
import { listSessions } from "../lib/sessions";
import type { Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  listSessions: vi.fn(),
}));

function game(id: number, price?: number | null): Session {
  return {
    id,
    documentId: `s${id}`,
    title: `Game ${id}`,
    date: `2026-01-0${id}T18:00:00.000Z`,
    capacity: 10,
    isOpen: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    price,
    players: [
      { id: id * 10, documentId: `p${id}`, name: "Petr", phone: "111", paid: false, canceled: false, createdAt: "2026-01-01T00:00:00.000Z" },
    ],
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <I18nProvider>
          <AdminDebts />
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.resetAllMocks());

describe("AdminDebts amounts", () => {
  it("shows each game's price, the debtor's total and the overall total", async () => {
    vi.mocked(listSessions).mockResolvedValue([game(1, 150), game(2, 100)]);
    renderPage();

    expect(await screen.findByText("Owes 250 Kč")).toBeInTheDocument();
    expect(screen.getByText("Total outstanding: 250 Kč")).toBeInTheDocument();
    expect(screen.getByText("150 Kč")).toBeInTheDocument();
    expect(screen.getByText("100 Kč")).toBeInTheDocument();
  });

  it("shows no amounts when no session has a price", async () => {
    vi.mocked(listSessions).mockResolvedValue([game(1), game(2, null)]);
    renderPage();

    expect(await screen.findByText("Petr")).toBeInTheDocument();
    expect(screen.queryByText(/Kč/)).not.toBeInTheDocument();
  });
});
