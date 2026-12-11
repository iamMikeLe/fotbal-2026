import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminBar from "./AdminBar";
import { I18nProvider } from "../lib/i18n";
import { AuthContext } from "../lib/useAuth";

const logout = vi.fn();

function renderBar(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <AuthContext.Provider value={{ user: null, loading: false, login: vi.fn(), logout }}>
          <Routes>
            <Route path="/" element={<p>Home page</p>} />
            <Route path="*" element={<AdminBar />} />
          </Routes>
        </AuthContext.Provider>
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe("AdminBar", () => {
  beforeEach(() => {
    localStorage.clear();
    logout.mockClear();
  });

  it("marks Unpaid as the current page on the debts route", () => {
    renderBar("/admin/debts");
    expect(screen.getByRole("link", { name: "Unpaid" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Sessions" })).not.toHaveAttribute("aria-current");
  });

  it("marks Sessions as current on a session page", () => {
    renderBar("/admin/s/abc");
    expect(screen.getByRole("link", { name: "Sessions" })).toHaveAttribute("aria-current", "page");
  });

  it("logs out and goes to the home page", async () => {
    renderBar("/admin");
    await userEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  it("shows Czech labels", () => {
    localStorage.setItem("language", "cs");
    renderBar("/admin");
    expect(screen.getByRole("link", { name: "Neplatiči" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Odhlásit se" })).toBeInTheDocument();
  });
});
