import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "./i18n";
import { useDocumentTitle } from "./useDocumentTitle";
import { useI18n } from "./useI18n";
import { titles } from "../i18n/titles";

function Screen({ name }: { name?: string }) {
  useDocumentTitle(name);
  return null;
}

function TranslatedScreen() {
  const { t, setLanguage } = useI18n();
  useDocumentTitle(t(titles, "players"));
  return <button onClick={() => setLanguage("cs")}>cs</button>;
}

describe("useDocumentTitle", () => {
  it("shows the screen name before the brand", () => {
    render(<Screen name="Friday" />);
    expect(document.title).toBe("Friday · Fotbal planner");
  });

  it("shows just the brand without a name", () => {
    render(<Screen />);
    expect(document.title).toBe("Fotbal planner");
  });

  it("shows just the brand for a blank name", () => {
    render(<Screen name="   " />);
    expect(document.title).toBe("Fotbal planner");
  });

  it("follows the name as it changes and never shows undefined", () => {
    const { rerender } = render(<Screen />);
    rerender(<Screen name="Friday" />);
    expect(document.title).toBe("Friday · Fotbal planner");
    rerender(<Screen />);
    expect(document.title).toBe("Fotbal planner");
  });

  it("is replaced by the next screen's title when navigating", () => {
    const first = render(<Screen name="Friday" />);
    first.unmount();
    render(<Screen name="Players" />);
    expect(document.title).toBe("Players · Fotbal planner");
  });

  it("updates when the language changes", async () => {
    localStorage.clear();
    render(
      <I18nProvider>
        <TranslatedScreen />
      </I18nProvider>,
    );
    expect(document.title).toBe("Players · Fotbal planner");
    await userEvent.setup().click(screen.getByRole("button"));
    expect(document.title).toBe("Hráči · Fotbal planner");
    localStorage.clear();
  });
});
