import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetPlayer, readRememberedPlayer, rememberPlayer } from "./rememberedPlayer";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("rememberedPlayer", () => {
  it("reads back what was saved and forgets it", () => {
    expect(readRememberedPlayer()).toBeNull();
    rememberPlayer({ name: "Alex", phone: "123456789" }, "p1");
    expect(readRememberedPlayer()).toEqual({ name: "Alex", phone: "123456789", playerIds: ["p1"] });
    forgetPlayer();
    expect(readRememberedPlayer()).toBeNull();
  });

  it("appends the player id on each registration and keeps the latest name and phone", () => {
    rememberPlayer({ name: "Alex", phone: "123456789" }, "p1");
    rememberPlayer({ name: "Alex B", phone: "771594730" }, "p2");
    expect(readRememberedPlayer()).toEqual({ name: "Alex B", phone: "771594730", playerIds: ["p1", "p2"] });
  });

  it("reads the older name-and-phone shape with no player ids", () => {
    localStorage.setItem("rememberedPlayer", JSON.stringify({ name: "Alex", phone: "123456789" }));
    expect(readRememberedPlayer()).toEqual({ name: "Alex", phone: "123456789", playerIds: [] });
    localStorage.setItem("rememberedPlayer", JSON.stringify({ name: "Alex", phone: "1", playerIds: ["p1", 5] }));
    expect(readRememberedPlayer()?.playerIds).toEqual(["p1"]);
  });

  it("ignores stored data that is not a name and phone", () => {
    localStorage.setItem("rememberedPlayer", "{not json");
    expect(readRememberedPlayer()).toBeNull();
    localStorage.setItem("rememberedPlayer", JSON.stringify({ name: 5 }));
    expect(readRememberedPlayer()).toBeNull();
  });

  it("survives storage that throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => rememberPlayer({ name: "Alex", phone: "123456789" }, "p1")).not.toThrow();
    expect(readRememberedPlayer()).toBeNull();
    expect(() => forgetPlayer()).not.toThrow();
  });
});
