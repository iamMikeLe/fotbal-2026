import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import CopyLinkButton from "./CopyLinkButton";
import { I18nProvider } from "../lib/i18n";

function mockClipboard(writeText: () => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
}

afterEach(() => vi.useRealTimers());

const renderButton = () =>
  render(
    <I18nProvider>
      <CopyLinkButton link="https://example.com/s/1" />
    </I18nProvider>,
  );

describe("CopyLinkButton", () => {
  it("shows Copied after the link is copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(writeText).toHaveBeenCalledWith("https://example.com/s/1");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  it("goes back to Copy link after about 1.5 seconds", async () => {
    mockClipboard(vi.fn().mockResolvedValue(undefined));
    vi.useFakeTimers();
    renderButton();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    });
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });

    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });

  it("shows an error when the clipboard refuses", async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await screen.findByText("Could not copy the link")).toBeInTheDocument();
  });
});
