import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import Layout from "./Layout";
import { I18nProvider } from "../lib/i18n";

function renderLayout() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <Layout />
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe("Layout language toggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "";
  });

  it("opens in English", () => {
    renderLayout();
    expect(screen.getByText(/Amatérský Fotbal/)).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("switches to Czech, sets lang and survives a remount", async () => {
    const user = userEvent.setup();
    const first = renderLayout();
    await user.click(screen.getByRole("button", { name: "CZ" }));
    expect(screen.getByRole("group", { name: "Jazyk" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("cs");
    first.unmount();

    renderLayout();
    expect(screen.getByRole("group", { name: "Jazyk" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CZ" })).toHaveAttribute("aria-pressed", "true");
  });
});
