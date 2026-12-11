import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "./i18n";
import { useI18n } from "./useI18n";

function Probe() {
  const { language, setLanguage } = useI18n();
  return <button onClick={() => setLanguage("cs")}>{language}</button>;
}

describe("I18nProvider with blocked storage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to English and still switches without saving", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByRole("button")).toHaveTextContent("en");
    await userEvent.setup().click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("cs");
    expect(document.documentElement.lang).toBe("cs");
  });
});
