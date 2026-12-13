import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import AfterGameForm from "./AfterGameForm";
import { I18nProvider } from "../../lib/i18n";
import type { Session } from "../../types";

const session = {
  documentId: "s1",
  fullVideoUrl: "https://youtube.com/watch?v=old",
  description: "Old recap",
} as Partial<Session> as Session; // partial fixture: only the fields the form reads

function renderForm(onSave = vi.fn()) {
  render(
    <I18nProvider>
      <AfterGameForm session={session} isSaving={false} onSave={onSave} onDirtyChange={vi.fn()} />
    </I18nProvider>,
  );
  return onSave;
}

describe("AfterGameForm", () => {
  it("saves the video link and the recap together", async () => {
    const onSave = renderForm();

    const video = screen.getByLabelText("Full match video (YouTube link)");
    await userEvent.clear(video);
    await userEvent.type(video, "https://youtube.com/watch?v=new");
    const recap = screen.getByLabelText("Match recap");
    await userEvent.clear(recap);
    await userEvent.type(recap, "We won");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSave).toHaveBeenCalledWith({
      fullVideoUrl: "https://youtube.com/watch?v=new",
      description: "We won",
    });
  });

  it("disables Save until something changed", async () => {
    renderForm();

    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Match recap"), "!");
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });
});
