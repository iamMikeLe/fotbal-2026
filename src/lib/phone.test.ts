import { describe, expect, it } from "vitest";
import { isValidPhone } from "./phone";

describe("isValidPhone", () => {
  it("accepts exactly 9 digits", () => {
    expect(isValidPhone("123456789")).toBe(true);
  });

  it("rejects 8 digits", () => {
    expect(isValidPhone("12345678")).toBe(false);
  });

  it("rejects letters", () => {
    expect(isValidPhone("12345678a")).toBe(false);
  });

  it("rejects spaces inside the number", () => {
    expect(isValidPhone("123 456 789")).toBe(false);
  });
});
