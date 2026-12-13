import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";
import { isNotFound } from "./api";

function failure(status?: number) {
  const response = status ? ({ status } as AxiosError["response"]) : undefined; // partial response
  return new AxiosError("failed", undefined, undefined, undefined, response);
}

describe("isNotFound", () => {
  it("is true for a 404 response", () => {
    expect(isNotFound(failure(404))).toBe(true);
  });

  it("is false for other statuses, network errors and non-axios errors", () => {
    expect(isNotFound(failure(500))).toBe(false);
    expect(isNotFound(failure())).toBe(false);
    expect(isNotFound(new Error("boom"))).toBe(false);
  });
});
