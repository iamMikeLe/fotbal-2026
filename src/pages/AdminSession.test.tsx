import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminSession from "./AdminSession";
import { I18nProvider } from "../lib/i18n";
import { getSession, updateSession } from "../lib/sessions";
import type { Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  getSession: vi.fn(),
  updateSession: vi.fn(),
  uploadFile: vi.fn(),
}));

const session = {
  id: 1,
  documentId: "s1",
  title: "Friday",
  capacity: 10,
  isOpen: true,
  players: [],
} as Partial<Session> as Session; // partial fixture: only the fields this page reads

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/admin/s/s1"]}>
        <I18nProvider>
          <Routes>
            <Route path="/admin/s/:id" element={<AdminSession />} />
          </Routes>
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AdminSession", () => {
  beforeEach(() => {
    vi.mocked(getSession).mockResolvedValue(session);
  });

  it("shows an error line when saving details fails", async () => {
    vi.mocked(updateSession).mockRejectedValue(new Error("boom"));
    renderPage();

    const title = await screen.findByPlaceholderText("Title");
    await userEvent.type(title, " cup");
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save the details");
  });

  it("disables the close button while the request is pending", async () => {
    vi.mocked(updateSession).mockReturnValue(new Promise(() => {}));
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Close session" }));

    expect(await screen.findByRole("button", { name: "Closing…" })).toBeDisabled();
  });
});
