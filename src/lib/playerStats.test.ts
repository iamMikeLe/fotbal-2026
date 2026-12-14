import { describe, expect, it } from "vitest";
import { collectPlayerStats, sortPlayerStats } from "./playerStats";
import type { Player, Session } from "../types";

function player(id: number, name: string, extra: Partial<Player> = {}): Player {
  return {
    id,
    documentId: `p${id}`,
    name,
    paid: true,
    canceled: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...extra,
  };
}

function session(id: number, date: string, players: Player[]): Session {
  return { id, documentId: `s${id}`, title: `Game ${id}`, date, capacity: 10, isOpen: true, createdAt: date, players };
}

describe("collectPlayerStats", () => {
  it("groups one phone under different names and counts cancellations apart from games", () => {
    const stats = collectPlayerStats([
      session(1, "2020-01-01T18:00:00.000Z", [player(1, "Petr", { phone: "777" })]),
      session(2, "2020-02-01T18:00:00.000Z", [player(2, "Petr N.", { phone: "777", paid: false })]),
      session(3, "2020-03-01T18:00:00.000Z", [player(3, "Petr", { phone: "777", canceled: true, paid: false })]),
    ]);
    expect(stats).toHaveLength(1);
    expect(stats[0]).toMatchObject({ games: 2, cancellations: 1, unpaid: 1, lastGame: "2020-02-01T18:00:00.000Z" });
  });

  it("groups phone-less players by name and ignores upcoming sessions", () => {
    const stats = collectPlayerStats([
      session(1, "2020-01-01T18:00:00.000Z", [player(1, "Eva"), player(2, " eva ")]),
      session(2, "2999-01-01T18:00:00.000Z", [player(3, "Eva")]),
    ]);
    expect(stats).toHaveLength(1);
    expect(stats[0].games).toBe(2);
  });

  it("has no last game for someone who only canceled", () => {
    const [only] = collectPlayerStats([
      session(1, "2020-01-01T18:00:00.000Z", [player(1, "Jan", { canceled: true })]),
    ]);
    expect(only).toMatchObject({ games: 0, cancellations: 1, lastGame: null });
  });
});

describe("collectPlayerStats and the waitlist", () => {
  it("counts no cancellation for a player who left the queue, but one for a placed player who canceled", () => {
    const stats = collectPlayerStats([
      session(1, "2020-01-01T18:00:00.000Z", [
        player(1, "Eva", { phone: "111", canceled: true, waitlisted: true }),
        player(2, "Jan", { phone: "222", canceled: true }),
      ]),
    ]);
    expect(stats).toHaveLength(1);
    expect(stats[0]).toMatchObject({ cancellations: 1 });
  });
});

describe("collectPlayerStats without a date", () => {
  it("does not use createdAt of a dateless closed session as the last game", () => {
    const closed: Session = { ...session(1, "", [player(1, "Jan")]), date: null, isOpen: false, createdAt: "2026-05-05T10:00:00.000Z" };
    const [only] = collectPlayerStats([closed]);
    expect(only).toMatchObject({ games: 1, lastGame: null });
  });
});

describe("sortPlayerStats", () => {
  const stats = collectPlayerStats([
    session(1, "2020-01-01T18:00:00.000Z", [player(1, "Ana"), player(2, "Bob")]),
    session(2, "2020-02-01T18:00:00.000Z", [player(3, "Bob")]),
  ]);

  it("sorts by a column in either direction, ties by name", () => {
    expect(sortPlayerStats(stats, "games", "desc", "en").map((s) => s.name)).toEqual(["Bob", "Ana"]);
    expect(sortPlayerStats(stats, "games", "asc", "en").map((s) => s.name)).toEqual(["Ana", "Bob"]);
    expect(sortPlayerStats(stats, "cancellations", "desc", "en").map((s) => s.name)).toEqual(["Ana", "Bob"]);
  });
});

describe("collectPlayerStats waitlist", () => {
  it("does not count a player who stayed on the waitlist as a game, an unpaid game or a last game", () => {
    const stats = collectPlayerStats([
      session(1, "2020-01-01T18:00:00.000Z", [player(1, "Petr", { phone: "777" })]),
      session(2, "2020-02-01T18:00:00.000Z", [player(2, "Petr", { phone: "777", paid: false, waitlisted: true })]),
      session(3, "2020-03-01T18:00:00.000Z", [player(3, "Jana", { phone: "888", paid: false, waitlisted: true })]),
    ]);
    expect(stats).toHaveLength(1);
    expect(stats[0]).toMatchObject({ name: "Petr", games: 1, unpaid: 0, lastGame: "2020-01-01T18:00:00.000Z" });
  });
});
