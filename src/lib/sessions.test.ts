import { describe, expect, it } from "vitest";
import { paidCounts, splitGames } from "./sessions";
import type { Player, Session } from "../types";

const hour = 60 * 60 * 1000;
const inHours = (n: number) => new Date(Date.now() + n * hour).toISOString();

function session(id: string, patch: Partial<Session> = {}): Session {
  return {
    id: 1,
    documentId: id,
    title: id,
    capacity: 10,
    isOpen: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

function player(patch: Partial<Player>): Player {
  return {
    id: 1,
    documentId: "p",
    name: "P",
    paid: false,
    canceled: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

describe("splitGames", () => {
  it("lists upcoming sessions soonest first, dateless last", () => {
    const { upcoming } = splitGames([
      session("none"),
      session("later", { date: inHours(48) }),
      session("soon", { date: inHours(2) }),
    ]);
    expect(upcoming.map((s) => s.documentId)).toEqual(["soon", "later", "none"]);
  });

  it("keeps a closed future session upcoming and a closed past one past", () => {
    const { upcoming, past } = splitGames([
      session("closed-future", { isOpen: false, date: inHours(5) }),
      session("closed-past", { isOpen: false, date: inHours(-5) }),
    ]);
    expect(upcoming.map((s) => s.documentId)).toEqual(["closed-future"]);
    expect(past.map((s) => s.documentId)).toEqual(["closed-past"]);
  });
});

describe("paidCounts", () => {
  it("ignores cancelled players", () => {
    const counts = paidCounts(
      session("x", {
        players: [
          player({ paid: true }),
          player({ paid: true, canceled: true }),
          player({ paid: false }),
        ],
      }),
    );
    expect(counts).toEqual({ paid: 1, total: 2 });
  });
});
