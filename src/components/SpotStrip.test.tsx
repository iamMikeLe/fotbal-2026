import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SpotStrip from "./SpotStrip";
import { I18nProvider } from "../lib/i18n";

function renderStrip(taken: number, capacity: number) {
  return render(
    <I18nProvider>
      <SpotStrip taken={taken} capacity={capacity} />
    </I18nProvider>,
  );
}

describe("SpotStrip", () => {
  it("renders one cell per place with the taken ones filled", () => {
    renderStrip(3, 5);
    const strip = screen.getByRole("img", { name: "3 / 5 registered" });
    expect(strip.querySelectorAll("[data-spot]")).toHaveLength(5);
    expect(strip.querySelectorAll('[data-spot="taken"]')).toHaveLength(3);
    expect(strip.querySelectorAll('[data-spot="free"]')).toHaveLength(2);
  });

  it("never fills more cells than there are places", () => {
    renderStrip(7, 4);
    const strip = screen.getByRole("img");
    expect(strip.querySelectorAll("[data-spot]")).toHaveLength(4);
    expect(strip.querySelectorAll('[data-spot="taken"]')).toHaveLength(4);
  });
});
