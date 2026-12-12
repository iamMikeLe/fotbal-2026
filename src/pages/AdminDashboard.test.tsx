import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminDashboard from "./AdminDashboard";
import { I18nProvider } from "../lib/i18n";
import { createSession, deleteSession, listSessions } from "../lib/sessions";
import type { Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  listSessions: vi.fn(),
  deleteSession: vi.fn(),
  createSession: vi.fn(),
}));

function makeSession(documentId: string, title: string, date: string): Session {
  return {
    id: 1,
    documentId,
    title,
    date,
    capacity: 10,
    isOpen: true,
    createdAt: "2026-01-01T10:00:00.000Z",
    players: [],
  };
}

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <I18nProvider>
          <AdminDashboard />
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  // jsdom has no <dialog> modal support; model the open state a browser would set.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

describe("AdminDashboard", () => {
  it("groups upcoming (soonest first) before past sessions", async () => {
    vi.mocked(listSessions).mockResolvedValue([
      makeSession("old", "Old game", "2020-01-01T18:00:00.000Z"),
      makeSession("later", "Later game", "2999-02-01T18:00:00.000Z"),
      makeSession("soon", "Soon game", "2999-01-01T18:00:00.000Z"),
    ]);
    renderDashboard();

    const upcoming = await screen.findByRole("region", { name: "Upcoming" });
    const titles = within(upcoming)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(titles).toEqual(["Soon game", "Later game"]);
    expect(within(screen.getByRole("region", { name: "Past" })).getByText("Old game")).toBeInTheDocument();
  });

  it("deletes only after the dialog is confirmed", async () => {
    vi.mocked(listSessions).mockResolvedValue([makeSession("s1", "Soon game", "2999-01-01T18:00:00.000Z")]);
    vi.mocked(deleteSession).mockResolvedValue(undefined);
    renderDashboard();

    await userEvent.click(await screen.findByRole("button", { name: "Delete Soon game" }));
    const dialog = screen.getByRole("dialog", { name: "Delete session?" });
    expect(deleteSession).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(deleteSession).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Delete Soon game" }));
    const reopened = screen.getByRole("dialog", { name: "Delete session?" });
    await userEvent.click(within(reopened).getByRole("button", { name: "Delete" }));
    expect(deleteSession).toHaveBeenCalledWith("s1");
  });

  it("rejects an empty capacity and shows Strapi's message when create fails", async () => {
    vi.mocked(listSessions).mockResolvedValue([]);
    vi.mocked(createSession).mockRejectedValue(
      Object.assign(new Error("Request failed with status code 400"), {
        isAxiosError: true,
        response: { data: { error: { message: "Title must be unique" } } },
      }),
    );
    renderDashboard();

    await userEvent.click(await screen.findByRole("button", { name: "New session" }));
    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.clear(screen.getByLabelText("Capacity"));
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));
    expect(createSession).not.toHaveBeenCalled();
    expect(screen.getByText("Capacity must be a number from 1 to 50")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Capacity"), "12");
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));
    expect(await screen.findByText("Title must be unique")).toBeInTheDocument();
  });
});
