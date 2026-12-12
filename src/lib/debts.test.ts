import { describe, expect, it } from "vitest";
import { collectDebtors, debtTotal, totalOwed } from "./debts";
import type { Player, Session } from "../types";

function player(id: number, patch: Partial<Player> = {}): Player {
  return {
    id,
    documentId: `p${id}`,
    name: `Player ${id}`,
    phone: `${id}00`,
    paid: false,
    canceled: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

function pastSession(id: number, players: Player[], price?: number | null): Session {
  return {
    id,
    documentId: `s${id}`,
    title: `Game ${id}`,
    date: `2026-01-0${id}T18:00:00.000Z`,
    capacity: 10,
    isOpen: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    price,
    players,
  };
}

describe("debt totals", () => {
  it("adds up the prices of what a player still owes", () => {
    const debtors = collectDebtors([
      pastSession(1, [player(1)], 150),
      pastSession(2, [player(1)], 100),
    ]);
    expect(debtTotal(debtors[0])).toBe(250);
    expect(totalOwed(debtors)).toBe(250);
  });

  it("skips sessions without a price, paid and canceled players", () => {
    const debtors = collectDebtors([
      pastSession(1, [player(1), player(2, { paid: true }), player(3, { canceled: true })], 150),
      pastSession(2, [player(1)]),
      pastSession(3, [player(1)], null),
    ]);
    expect(debtors).toHaveLength(1);
    expect(debtors[0].debts).toHaveLength(3);
    expect(debtTotal(debtors[0])).toBe(150);
    expect(totalOwed(debtors)).toBe(150);
  });

  it("does not charge players who were still queued when the game ended", () => {
    const debtors = collectDebtors([
      pastSession(1, [player(1), player(2, { waitlisted: true })], 150),
    ]);
    expect(debtors.map((d) => d.name)).toEqual(["Player 1"]);
    expect(totalOwed(debtors)).toBe(150);
  });
});
