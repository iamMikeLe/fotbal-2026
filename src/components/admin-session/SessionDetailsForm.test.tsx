import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SessionDetailsForm from "./SessionDetailsForm";
import { I18nProvider } from "../../lib/i18n";
import type { Session } from "../../types";

const base: Session = {
  id: 1,
  documentId: "s1",
  title: "Friday",
  capacity: 10,
  isOpen: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function renderForm(session: Session, onSave = vi.fn()) {
  render(
    <I18nProvider>
      <SessionDetailsForm session={session} isSaving={false} onSave={onSave} onDirtyChange={vi.fn()} />
    </I18nProvider>,
  );
  return onSave;
}

const priceField = () => screen.getByLabelText("Price per player (Kč)");

describe("SessionDetailsForm price", () => {
  it("shows the saved price and saves a changed one", async () => {
    const onSave = renderForm({ ...base, price: 120 });
    expect(priceField()).toHaveValue(120);

    await userEvent.clear(priceField());
    await userEvent.type(priceField(), "150");
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ details: expect.objectContaining({ price: 150 }) }),
      expect.any(Function),
    );
  });

  it("is empty for a session without a price and saves no price", async () => {
    const onSave = renderForm(base);
    expect(priceField()).toHaveValue(null);

    await userEvent.type(screen.getByLabelText("Title"), "!");
    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    expect(onSave.mock.calls[0][0].details.price).toBeNull();
  });

  it("blocks saving a negative price", async () => {
    renderForm(base);
    await userEvent.type(priceField(), "-3");

    expect(screen.getByText("Price must be a whole number of crowns, 0 or more")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save details" })).toBeDisabled();
  });
});
