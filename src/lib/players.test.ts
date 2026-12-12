import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";
import { registerPlayer } from "./players";

vi.mock("./api", () => ({ api: { post: vi.fn() } }));

beforeEach(() => {
  vi.mocked(api.post).mockResolvedValue({ data: { data: { documentId: "p1" } } });
});

describe("registerPlayer", () => {
  it("asks for a place on the waitlist only when told to", async () => {
    await registerPlayer("s1", { name: " Alex ", phone: " 771594729 ", waitlist: true });

    expect(api.post).toHaveBeenCalledWith("/players", {
      data: { name: "Alex", phone: "771594729", session: "s1", waitlist: true },
    });
  });

  it("sends no waitlist flag for a normal sign-up", async () => {
    await registerPlayer("s1", { name: "Alex", phone: "771594729" });

    expect(api.post).toHaveBeenCalledWith("/players", {
      data: { name: "Alex", phone: "771594729", session: "s1" },
    });
  });
});
