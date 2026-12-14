import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PhoneConfirmDialog from "./PhoneConfirmDialog";
import { I18nProvider } from "../../lib/i18n";

function renderDialog(onConfirm = vi.fn().mockResolvedValue(undefined), initialPhone?: string) {
  const onClose = vi.fn();
  render(
    <I18nProvider>
      <PhoneConfirmDialog
        title="Confirm payment"
        description="Enter your phone"
        backLabel="Cancel"
        confirmLabel="Confirm"
        pendingLabel="Confirming…"
        confirmClassName="btn-primary"
        failureMessage="Could not mark as paid"
        isPending={false}
        onConfirm={onConfirm}
        initialPhone={initialPhone}
        onClose={onClose}
      />
    </I18nProvider>,
  );
  return { onConfirm, onClose };
}

describe("PhoneConfirmDialog", () => {
  it("closes on Escape", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDialog();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalled();
  });

  it("shows a translated error beside the phone field for a bad number", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    await user.type(screen.getByLabelText("Phone number"), "12");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Phone number")).toHaveAccessibleDescription(
      "Phone must be exactly 9 digits (e.g. 123456789)",
    );
  });

  it("shows the failure message when the confirmation fails", async () => {
    const user = userEvent.setup();
    renderDialog(vi.fn().mockRejectedValue(new Error("nope")));

    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not mark as paid");
  });

  it("pre-fills the phone when one is given and still sends it", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog(undefined, "123456789");

    expect(screen.getByLabelText("Phone number")).toHaveValue("123456789");
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledWith("123456789");
  });
});
