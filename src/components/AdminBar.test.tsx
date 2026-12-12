import { useState } from "react";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminBar from "./AdminBar";
import Logout from "./Logout";
import RequireAuth from "./RequireAuth";
import { I18nProvider } from "../lib/i18n";
import { AuthContext } from "../lib/useAuth";
import type { AuthUser } from "../types";

const logout = vi.fn();

// A signed-in admin whose logout really clears the user, like AuthProvider.
function SignedIn({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>({ id: 1, username: "admin", email: "admin@example.com" });
  const value = {
    user,
    loading: false,
    login: vi.fn(),
    logout: () => {
      logout();
      setUser(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <SignedIn>
          <Routes>
            <Route path="/" element={<Link to="/s/1">Home page</Link>} />
            <Route path="/s/:id" element={<p>Public session</p>} />
            <Route path="/logout" element={<Logout />} />
            <Route path="/admin/login" element={<p>Login page</p>} />
            <Route
              element={
                <RequireAuth>
                  <AdminBar />
                  <Outlet />
                </RequireAuth>
              }
            >
              <Route path="/admin" element={<Link to="/s/1">Open public page</Link>} />
              <Route path="/admin/debts" element={<p>Debts page</p>} />
              <Route path="/admin/players" element={<p>Players page</p>} />
              <Route path="/admin/s/:id" element={<p>Admin session</p>} />
            </Route>
          </Routes>
        </SignedIn>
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
    renderApp("/admin/debts");
    expect(screen.getByRole("link", { name: "Unpaid" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Sessions" })).not.toHaveAttribute("aria-current");
  });

  it("marks Players as current on the players route, and only that link", () => {
    renderApp("/admin/players");
    expect(screen.getByRole("link", { name: "Players" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Sessions" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Unpaid" })).not.toHaveAttribute("aria-current");
  });

  it("marks Sessions as current on a session page", () => {
    renderApp("/admin/s/abc");
    expect(screen.getByRole("link", { name: "Sessions" })).toHaveAttribute("aria-current", "page");
  });

  it("logs out and lands on the home page, not the login page", async () => {
    renderApp("/admin");
    await userEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(logout).toHaveBeenCalled();
    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("does not log out when following a link to a public page", async () => {
    renderApp("/admin");
    await userEvent.click(screen.getByRole("link", { name: "Open public page" }));
    expect(screen.getByText("Public session")).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it("shows Czech labels", () => {
    localStorage.setItem("language", "cs");
    renderApp("/admin");
    expect(screen.getByRole("link", { name: "Neplatiči" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hráči" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Odhlásit se" })).toBeInTheDocument();
  });
});
