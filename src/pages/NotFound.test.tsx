import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import NotFound from "./NotFound";
import { I18nProvider } from "../lib/i18n";

describe("NotFound", () => {
  it("says the page doesn't exist and links home without a Retry", () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <NotFound />
        </MemoryRouter>
      </I18nProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "This page doesn't exist" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("sets the page title", () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <NotFound />
        </MemoryRouter>
      </I18nProvider>,
    );

    expect(document.title).toBe("Page not found · Fotbal planner");
  });
});
