import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreateSessionForm from "./CreateSessionForm";
import { I18nProvider } from "../../lib/i18n";
import { createSession } from "../../lib/sessions";
import type { Session } from "../../types";

vi.mock("../../lib/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/sessions")>()),
  createSession: vi.fn(),
  uploadFile: vi.fn(),
}));

const onDone = vi.fn();

function renderForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <CreateSessionForm sessions={[]} onDone={onDone} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.resetAllMocks());

describe("CreateSessionForm", () => {
  it("creates the session with a numeric capacity, then calls onDone", async () => {
    vi.mocked(createSession).mockResolvedValue({} as Session); // partial mock: the form ignores the result
    renderForm();

    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.clear(screen.getByLabelText("Capacity"));
    await userEvent.type(screen.getByLabelText("Capacity"), "12");
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));

    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ title: "Friday", capacity: 12 }));
  });

  it("rejects an empty capacity without calling the API", async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.clear(screen.getByLabelText("Capacity"));
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));

    expect(createSession).not.toHaveBeenCalled();
    expect(screen.getByText("Capacity must be a number from 1 to 50")).toBeInTheDocument();
  });

  it("shows Strapi's message when the create fails", async () => {
    vi.mocked(createSession).mockRejectedValue(
      Object.assign(new Error("Request failed with status code 400"), {
        isAxiosError: true,
        response: { data: { error: { message: "Title must be unique" } } },
      }),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));

    expect(await screen.findByText("Title must be unique")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe("CreateSessionForm price", () => {
  it("sends a whole-crown price", async () => {
    vi.mocked(createSession).mockResolvedValue({} as Session); // partial mock: the form ignores the result
    renderForm();

    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.type(screen.getByLabelText("Price per player (Kč)"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));

    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ price: 150 }));
  });

  it("leaves the price out when the field is empty", async () => {
    vi.mocked(createSession).mockResolvedValue({} as Session); // partial mock: the form ignores the result
    renderForm();

    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));

    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(vi.mocked(createSession).mock.calls[0][0].price).toBeUndefined();
  });

  it("rejects a negative price without calling the API", async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText("Title"), "Friday");
    await userEvent.type(screen.getByLabelText("Price per player (Kč)"), "-5");
    await userEvent.click(screen.getByRole("button", { name: "Create session" }));

    expect(createSession).not.toHaveBeenCalled();
    expect(screen.getByText("Price must be a whole number of crowns, 0 or more")).toBeInTheDocument();
  });
});
