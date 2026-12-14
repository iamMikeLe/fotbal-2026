import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import RegisterForm from "./RegisterForm";
import { I18nProvider } from "../../lib/i18n";

function renderForm(patch: Partial<React.ComponentProps<typeof RegisterForm>> = {}) {
  const props = {
    waitlist: false,
    isDuplicate: () => false,
    isPending: false,
    onRegister: vi.fn().mockResolvedValue({ place: 10, waitlisted: false }),
    onAddToCalendar: vi.fn(),
    onClose: vi.fn(),
    ...patch,
  };
  render(
    <I18nProvider>
      <RegisterForm {...props} />
    </I18nProvider>,
  );
  return props;
}

describe("RegisterForm", () => {
  it("registers with a valid name and phone and shows the place number", async () => {
    const user = userEvent.setup();
    const props = renderForm();

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(props.onRegister).toHaveBeenCalledWith({ name: "Alex", phone: "123456789" });
    expect(await screen.findByText("You're in, number 10")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add to calendar/i }));
    expect(props.onAddToCalendar).toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(props.onClose).toHaveBeenCalled();
  });

  it("keeps the form open and shows the API error", async () => {
    const user = userEvent.setup();
    const onRegister = vi.fn().mockRejectedValue(new Error("boom"));
    const props = renderForm({ onRegister });

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Registration failed");
    expect(screen.getByLabelText("Name")).toHaveValue("Alex");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows field errors next to their field", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "12");
    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(screen.getByLabelText("Phone number")).toHaveAccessibleDescription(
      "Phone must be exactly 9 digits (e.g. 123456789)",
    );
  });

  it("reveals the long privacy text on request", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.queryByText(/used so we can contact you/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Why we ask" }));
    expect(screen.getByText(/used so we can contact you/)).toBeInTheDocument();
  });

  it("pre-fills the form with the remembered player", async () => {
    const user = userEvent.setup();
    const props = renderForm({ initialPlayer: { name: "Alex", phone: "123456789" } });

    expect(screen.getByLabelText("Name")).toHaveValue("Alex");
    expect(screen.getByLabelText("Phone number")).toHaveValue("123456789");
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(props.onRegister).toHaveBeenCalledWith({ name: "Alex", phone: "123456789" });
  });

  it("joins the waitlist of a full session and shows the queue position", async () => {
    const user = userEvent.setup();
    const props = renderForm({
      waitlist: true,
      onRegister: vi.fn().mockResolvedValue({ place: 3, waitlisted: true }),
    });

    expect(screen.getByText(/The session is full/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));

    expect(props.onRegister).toHaveBeenCalledWith({ name: "Alex", phone: "123456789" });
    expect(await screen.findByText("You're on the waitlist, number 3")).toBeInTheDocument();
  });

  it("confirms a real place when a place freed up meanwhile", async () => {
    const user = userEvent.setup();
    renderForm({ waitlist: true, onRegister: vi.fn().mockResolvedValue({ place: 4, waitlisted: false }) });

    await user.type(screen.getByLabelText("Name"), "Alex");
    await user.type(screen.getByLabelText("Phone number"), "123456789");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));

    expect(await screen.findByText("You're in, number 4")).toBeInTheDocument();
  });
});
