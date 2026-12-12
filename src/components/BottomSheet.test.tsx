import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BottomSheet from "./BottomSheet";
import { I18nProvider } from "../lib/i18n";

function sheet(onClose = vi.fn()) {
  return (
    <I18nProvider>
      <BottomSheet title="Sheet" onClose={onClose}>
        <button>First</button>
        <input aria-label="Field" data-autofocus />
      </BottomSheet>
    </I18nProvider>
  );
}

describe("BottomSheet", () => {
  it("focuses the autofocus element on mount and calls onClose on Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(sheet(onClose));

    expect(screen.getByRole("dialog", { name: "Sheet" })).toBeInTheDocument();
    expect(screen.getByLabelText("Field")).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("returns focus to the opener on unmount", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(sheet());

    unmount();

    expect(opener).toHaveFocus();
    opener.remove();
  });

  it("does not move focus when the opener was removed meanwhile", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const other = document.createElement("button");
    document.body.appendChild(other);
    const { unmount } = render(sheet());

    opener.remove();
    other.focus();
    unmount();

    expect(other).toHaveFocus();
    other.remove();
  });
});
