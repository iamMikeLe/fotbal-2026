import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PaymentInfoCard from "./PaymentInfoCard";
import { I18nProvider } from "../lib/i18n";

function renderCard(session: Parameters<typeof PaymentInfoCard>[0]["session"]) {
  return render(
    <I18nProvider>
      <PaymentInfoCard session={session} />
    </I18nProvider>,
  );
}

describe("PaymentInfoCard price", () => {
  it("shows the amount per player", () => {
    renderCard({ paymentInfo: "Account 123", price: 150 });
    expect(screen.getByText("150 Kč")).toBeInTheDocument();
  });

  it("shows the labelled amount when there is no other payment info", () => {
    renderCard({ price: 150 });
    expect(screen.getByText(/Price per player:/)).toBeInTheDocument();
    expect(screen.getByText("150 Kč")).toBeInTheDocument();
  });

  it("shows the labelled amount in the collapsed summary", () => {
    render(
      <I18nProvider>
        <PaymentInfoCard session={{ paymentInfo: "Account 123", price: 150 }} collapsed />
      </I18nProvider>,
    );
    expect(screen.getByRole("group").querySelector("summary")).toHaveTextContent("Price per player: 150 Kč");
  });

  it("looks as before without a price", () => {
    renderCard({ paymentInfo: "Account 123", price: null });
    expect(screen.queryByText(/Kč/)).not.toBeInTheDocument();
    expect(screen.getByText("Account 123")).toBeInTheDocument();
  });

  it("renders nothing without payment details or price", () => {
    const { container } = renderCard({});
    expect(container).toBeEmptyDOMElement();
  });
});
