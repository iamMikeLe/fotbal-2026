import { AxiosError } from "axios";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminSession from "./AdminSession";
import { I18nProvider } from "../lib/i18n";
import { createSession, getSession, updateSession } from "../lib/sessions";
import type { Session } from "../types";

vi.mock("../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/sessions")>()),
  createSession: vi.fn(),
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
            <Route
              path="/admin/s/:id"
              element={<><Link to="/elsewhere">Elsewhere</Link><AdminSession /></>}
            />
            <Route path="/elsewhere" element={<p>Elsewhere page</p>} />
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

    const title = await screen.findByLabelText("Title");
    await userEvent.type(title, " cup");
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save the details");
  });

  it("sends no price when saving a session that has none", async () => {
    vi.mocked(updateSession).mockResolvedValue(session);
    renderPage();

    await userEvent.type(await screen.findByLabelText("Title"), " cup");
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    await vi.waitFor(() => expect(updateSession).toHaveBeenCalled());
    expect(vi.mocked(updateSession).mock.calls[0][1]).not.toHaveProperty("price");
  });

  it("sends price null when the price is cleared", async () => {
    vi.mocked(getSession).mockResolvedValue({ ...session, price: 150 });
    vi.mocked(updateSession).mockResolvedValue(session);
    renderPage();

    await userEvent.clear(await screen.findByLabelText("Price per player (Kč)"));
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    await vi.waitFor(() => expect(updateSession).toHaveBeenCalled());
    expect(vi.mocked(updateSession).mock.calls[0][1]).toHaveProperty("price", null);
  });

  it("disables the close button while the request is pending", async () => {
    vi.mocked(updateSession).mockReturnValue(new Promise(() => {}));
    renderPage();

    await userEvent.click(await screen.findByRole("switch", { name: /Open for sign-ups/ }));

    await vi.waitFor(() => expect(screen.getByRole("switch")).toBeDisabled());
  });

  it("shows the after-game form only once the session has started", async () => {
    vi.mocked(getSession).mockResolvedValue({ ...session, date: "2999-01-01T18:00:00.000Z" });
    const { unmount } = renderPage();
    await screen.findByLabelText("Title");
    expect(screen.queryByRole("heading", { name: "After the game" })).not.toBeInTheDocument();
    unmount();

    vi.mocked(getSession).mockResolvedValue({ ...session, date: "2000-01-01T18:00:00.000Z" });
    renderPage();
    expect(await screen.findByRole("heading", { name: "After the game" })).toBeInTheDocument();
  });

  it("keeps the recap editable for a closed session with no date", async () => {
    vi.mocked(getSession).mockResolvedValue({ ...session, isOpen: false, date: null });
    renderPage();

    expect(await screen.findByRole("heading", { name: "After the game" })).toBeInTheDocument();
  });

  it("does not allow an empty capacity", async () => {
    renderPage();

    const capacity = await screen.findByLabelText("Capacity");
    await userEvent.clear(capacity);

    expect(screen.getByText("Capacity must be a number from 1 to 50")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save details" })).toBeDisabled();
  });

  it("asks before leaving with unsaved changes", async () => {
    renderPage();

    await userEvent.type(await screen.findByLabelText("Title"), " cup");
    await userEvent.click(screen.getByRole("link", { name: "Elsewhere" }));

    const dialog = screen.getByRole("dialog", { name: "Leave this page?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Stay" }));
    expect(screen.queryByText("Elsewhere page")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Elsewhere" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Leave" }));
    expect(await screen.findByText("Elsewhere page")).toBeInTheDocument();
  });
});

describe("AdminSession next week's game", () => {
  const created = { ...session, documentId: "s2" };

  beforeEach(() => {
    vi.mocked(getSession).mockResolvedValue(session);
    vi.mocked(createSession).mockReset();
  });

  it("creates the copy and opens it", async () => {
    vi.mocked(createSession).mockResolvedValue(created);
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Create next week's" }));

    await vi.waitFor(() => expect(getSession).toHaveBeenCalledWith("s2"));
    expect(vi.mocked(createSession).mock.calls[0][0]).toMatchObject({ title: "Friday", capacity: 10 });
  });

  it("creates one session when the button is clicked twice in the same tick", async () => {
    vi.mocked(createSession).mockResolvedValue(created);
    renderPage();

    const button = await screen.findByRole("button", { name: "Create next week's" });
    act(() => { button.click(); button.click(); });

    await vi.waitFor(() => expect(getSession).toHaveBeenCalledWith("s2"));
    expect(createSession).toHaveBeenCalledTimes(1);
  });

  it("asks first when there are unsaved changes, and creates nothing on Stay", async () => {
    vi.mocked(createSession).mockResolvedValue(created);
    renderPage();

    await userEvent.type(await screen.findByLabelText("Title"), " cup");
    await userEvent.click(screen.getByRole("button", { name: "Create next week's" }));
    const dialog = screen.getByRole("dialog", { name: "Leave this page?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Stay" }));
    expect(createSession).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Create next week's" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Leave" }));
    await vi.waitFor(() => expect(createSession).toHaveBeenCalledTimes(1));
  });

  it("shows the error and stays on the page when creating fails", async () => {
    vi.mocked(createSession).mockRejectedValue(new Error("boom"));
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Create next week's" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not create next week's game");
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
  });
});

describe("AdminSession load failures", () => {
  beforeEach(() => {
    vi.mocked(getSession).mockReset();
  });

  it("says the game doesn't exist for a 404", async () => {
    const response = { status: 404 } as AxiosError["response"]; // partial response
    vi.mocked(getSession).mockRejectedValue(new AxiosError("nope", undefined, undefined, undefined, response));
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("This game doesn't exist");
  });

  it("keeps the page and unsaved edits when a refetch fails after data loaded", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(session);
    vi.mocked(getSession).mockRejectedValue(new Error("Network Error"));
    vi.mocked(updateSession).mockResolvedValue(session);
    renderPage();

    await userEvent.type(await screen.findByLabelText("Title"), " cup");
    await userEvent.click(screen.getByRole("switch", { name: /Open for sign-ups/ }));
    await vi.waitFor(() => expect(getSession).toHaveBeenCalledTimes(2));

    expect(screen.getByLabelText("Title")).toHaveValue("Friday cup");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("offers Retry for a network error and Retry refetches", async () => {
    vi.mocked(getSession).mockRejectedValueOnce(new Error("Network Error"));
    vi.mocked(getSession).mockResolvedValue(session);
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't load");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByLabelText("Title")).toBeInTheDocument();
  });
});
