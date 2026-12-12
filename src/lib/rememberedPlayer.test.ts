import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetPlayer, readRememberedPlayer, rememberPlayer } from "./rememberedPlayer";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("rememberedPlayer", () => {
  it("reads back what was saved and forgets it", () => {
    expect(readRememberedPlayer()).toBeNull();
    rememberPlayer({ name: "Alex", phone: "771594729" });
    expect(readRememberedPlayer()).toEqual({ name: "Alex", phone: "771594729" });
    forgetPlayer();
    expect(readRememberedPlayer()).toBeNull();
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
    expect(() => rememberPlayer({ name: "Alex", phone: "771594729" })).not.toThrow();
    expect(readRememberedPlayer()).toBeNull();
    expect(() => forgetPlayer()).not.toThrow();
  });
});
