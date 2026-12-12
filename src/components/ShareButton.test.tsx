import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShareButton from "./ShareButton";
import { I18nProvider } from "../lib/i18n";
import type { Session } from "../types";

const session: Session = {
  id: 1,
  documentId: "s-1",
  title: "Fotbal",
  date: "2026-12-11T17:00:00.000Z",
  capacity: 10,
  isOpen: true,
  createdAt: "2026-01-01T10:00:00.000Z",
  players: [
    { id: 1, documentId: "p-1", name: "A", paid: false, canceled: false, createdAt: "2026-01-01T10:00:00.000Z" },
    { id: 2, documentId: "p-2", name: "B", paid: false, canceled: true, createdAt: "2026-01-01T10:00:00.000Z" },
  ],
};
const link = "https://example.com/s/s-1";

function setNavigator(values: { share?: unknown; canShare?: unknown }) {
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(navigator, key, { value, configurable: true });
  }
}

afterEach(() => {
  for (const key of ["share", "canShare"]) Reflect.deleteProperty(navigator, key);
  localStorage.clear();
});

const renderButton = () =>
  render(
    <I18nProvider>
      <ShareButton session={session} link={link} />
    </I18nProvider>,
  );

describe("ShareButton", () => {
  it("opens the share sheet with title, text and link", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigator({ share });
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(share).toHaveBeenCalledTimes(1);
    const data = share.mock.calls[0][0];
    expect(data.title).toBe("Fotbal");
    expect(data.url).toBe(link);
    expect(data.text).toContain("9 spots left");
  });

  it("says the spots left in Czech with the right plural", async () => {
    localStorage.setItem("language", "cs");
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigator({ share });
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Sdílet" }));

    expect(share.mock.calls[0][0].text).toContain("9 míst");
  });

  it("falls back to copying the link when sharing is not available", () => {
    renderButton();

    expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });

  it("falls back to copying when the browser cannot share this data", () => {
    setNavigator({ share: vi.fn(), canShare: () => false });
    renderButton();

    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });

  it("shows no error when the user cancels", async () => {
    setNavigator({ share: vi.fn().mockRejectedValue(new DOMException("cancelled", "AbortError")) });
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an alert when sharing fails for another reason", async () => {
    setNavigator({ share: vi.fn().mockRejectedValue(new Error("boom")) });
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not share the game");
  });
});
