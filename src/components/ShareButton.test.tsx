import type { ComponentProps } from "react";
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

const renderButton = (props: Partial<ComponentProps<typeof ShareButton>> = {}, game: Session = session) =>
  render(
    <I18nProvider>
      <ShareButton session={game} link={link} {...props} />
    </I18nProvider>,
  );

const withPlayers = (count: number): Session => ({
  ...session,
  players: Array.from({ length: count }, (_, id) => ({
    id,
    documentId: `p-${id}`,
    name: `P${id}`,
    paid: false,
    canceled: false,
    createdAt: "2026-01-01T10:00:00.000Z",
  })),
});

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

  it("ignores a second tap while the share sheet is open", async () => {
    let finish: () => void = () => {};
    const share = vi.fn().mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    setNavigator({ share });
    renderButton();

    await userEvent.dblClick(screen.getByRole("button", { name: "Share" }));
    finish();

    expect(share).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows no error for InvalidStateError", async () => {
    setNavigator({ share: vi.fn().mockRejectedValue(new DOMException("open", "InvalidStateError")) });
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // The session has capacity 10; "taken" is how many players hold a spot.
  it.each([
    ["en", 9, "1 spot left"],
    ["en", 8, "2 spots left"],
    ["cs", 9, "zbývá 1 místo"],
    ["cs", 8, "zbývají 2 místa"],
    ["cs", 5, "zbývá 5 míst"],
    ["en", 10, "full"],
    ["cs", 10, "obsazeno"],
  ])("writes the spots left in %s with %i players taking part", async (language, taken, expected) => {
    localStorage.setItem("language", language);
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigator({ share });
    renderButton({}, withPlayers(taken));

    await userEvent.click(screen.getByRole("button", { name: language === "en" ? "Share" : "Sdílet" }));

    expect(share.mock.calls[0][0].text).toContain(expected);
  });

  it("renders nothing when sharing is unavailable and the fallback is none", () => {
    const { container } = renderButton({ fallback: "none" });

    expect(container).toBeEmptyDOMElement();
  });
});
