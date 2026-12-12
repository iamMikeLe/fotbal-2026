import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorState from "./ErrorState";
import { I18nProvider } from "../lib/i18n";

function renderState(props: Parameters<typeof ErrorState>[0]) {
  return render(
    <I18nProvider>
      <MemoryRouter>
        <ErrorState {...props} />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe("ErrorState", () => {
  afterEach(() => localStorage.clear());

  it("shows the message, a Retry button and a link home", async () => {
    const onRetry = vi.fn();
    renderState({ message: "Could not load", onRetry });

    expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });

  it("renders the message as a heading when asked", () => {
    renderState({ message: "Gone", heading: true });

    expect(screen.getByRole("heading", { level: 1, name: "Gone" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("leaves out Retry when there is nothing to retry", () => {
    renderState({ message: "Gone" });

    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toBeInTheDocument();
  });

  it("is in Czech when Czech is chosen", () => {
    localStorage.setItem("language", "cs");
    renderState({ message: "x", onRetry: vi.fn() });

    expect(screen.getByRole("button", { name: "Zkusit znovu" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Zpět na úvod" })).toBeInTheDocument();
  });
});
