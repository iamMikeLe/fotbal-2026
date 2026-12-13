import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";

const onAction = vi.fn();

function Harness({ dirty }: { dirty: boolean }) {
  const guard = useUnsavedChangesGuard(dirty);
  return (
    <div>
      <a href="/elsewhere" onClick={(e) => e.preventDefault()}>Inside</a>
      <a href="/elsewhere" target="_blank" onClick={(e) => e.preventDefault()}>New tab</a>
      <a href="tel:123" onClick={(e) => e.preventDefault()}>Call</a>
      <button onClick={guard.stay}>Stay</button>
      <button onClick={guard.leave}>Leave</button>
      <button onClick={() => guard.runOrAsk(() => onAction())}>Action</button>
      <p>{guard.isAsking ? `asking ${guard.pendingPath ?? "action"}` : "quiet"}</p>
    </div>
  );
}

function renderHarness(dirty: boolean) {
  return render(<MemoryRouter><Harness dirty={dirty} /></MemoryRouter>);
}

afterEach(() => {
  vi.restoreAllMocks();
  onAction.mockClear();
});

describe("useUnsavedChangesGuard", () => {
  it("asks on a link click while there are unsaved changes, and not once they are saved", async () => {
    const { rerender } = renderHarness(true);

    await userEvent.click(screen.getByRole("link", { name: "Inside" }));
    expect(screen.getByText("asking /elsewhere")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Stay" }));
    rerender(<MemoryRouter><Harness dirty={false} /></MemoryRouter>);
    await userEvent.click(screen.getByRole("link", { name: "Inside" }));
    expect(screen.getByText("quiet")).toBeInTheDocument();
  });

  it("does not ask when nothing is unsaved", async () => {
    renderHarness(false);

    await userEvent.click(screen.getByRole("link", { name: "Inside" }));

    expect(screen.getByText("quiet")).toBeInTheDocument();
  });

  it("lets modifier clicks, new-tab links and tel links pass", async () => {
    renderHarness(true);

    const user = userEvent.setup();
    await user.keyboard("{Control>}");
    await user.click(screen.getByRole("link", { name: "Inside" }));
    await user.keyboard("{/Control}");
    await user.click(screen.getByRole("link", { name: "New tab" }));
    await user.click(screen.getByRole("link", { name: "Call" }));

    expect(screen.getByText("quiet")).toBeInTheDocument();
  });

  it("runs an action at once when nothing is unsaved", async () => {
    renderHarness(false);

    await userEvent.click(screen.getByRole("button", { name: "Action" }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("holds an action while there are unsaved changes and runs it only on Leave", async () => {
    renderHarness(true);

    await userEvent.click(screen.getByRole("button", { name: "Action" }));
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByText("asking action")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(onAction).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Action" }));
    await userEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.getByText("quiet")).toBeInTheDocument();
  });

  it("registers beforeunload only while there are unsaved changes", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");

    const { rerender, unmount } = renderHarness(false);
    expect(add).not.toHaveBeenCalledWith("beforeunload", expect.anything());

    rerender(<MemoryRouter><Harness dirty /></MemoryRouter>);
    expect(add).toHaveBeenCalledWith("beforeunload", expect.anything());

    rerender(<MemoryRouter><Harness dirty={false} /></MemoryRouter>);
    expect(remove).toHaveBeenCalledWith("beforeunload", expect.anything());
    unmount();
  });
});
