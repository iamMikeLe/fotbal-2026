import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  formatPrice,
  formatSessionWhen,
  nextWeekInput,
  paidCounts,
  parsePrice,
  splitGames,
  waitlistQueue,
} from "./sessions";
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

  it("does not count players on the waitlist as taken", () => {
    const counts = paidCounts(
      session("x", { players: [player({ paid: true }), player({ paid: true, waitlisted: true }), player({ waitlisted: true })] }),
    );
    expect(counts).toEqual({ paid: 1, total: 1 });
  });
});

describe("waitlistQueue", () => {
  it("returns the waitlisted players oldest first and leaves out placed and cancelled ones", () => {
    const queue = waitlistQueue([
      player({ documentId: "late", waitlisted: true, createdAt: "2026-01-03T00:00:00.000Z" }),
      player({ documentId: "placed" }),
      player({ documentId: "gone", waitlisted: true, canceled: true }),
      player({ documentId: "early", waitlisted: true, createdAt: "2026-01-02T00:00:00.000Z" }),
    ]);
    expect(queue.map((p) => p.documentId)).toEqual(["early", "late"]);
  });

  it("is empty when nobody is queued", () => {
    expect(waitlistQueue([player({})])).toEqual([]);
  });
});

describe("formatSessionWhen", () => {
  const start = new Date(2026, 11, 11, 18, 0).toISOString();
  const end = new Date(2026, 11, 11, 19, 30).toISOString();
  const nextDay = new Date(2026, 11, 12, 2, 0).toISOString();

  it("formats a same-day range in English by default, without seconds", () => {
    expect(formatSessionWhen(start, end)).toBe("Fri 11 Dec · 18:00–19:30");
  });

  it("formats a same-day range in Czech", () => {
    expect(formatSessionWhen(start, end, "no date", "cs")).toBe("Pá 11. 12. · 18:00–19:30");
  });

  it("formats a session without an end in both languages", () => {
    expect(formatSessionWhen(start)).toBe("Fri 11 Dec · 18:00");
    expect(formatSessionWhen(start, null, "no date", "cs")).toBe("Pá 11. 12. · 18:00");
  });

  it("formats a range over two days and a missing date", () => {
    expect(formatSessionWhen(start, nextDay)).toBe("Fri 11 Dec · 18:00 – Sat 12 Dec · 02:00");
    expect(formatSessionWhen(null, null, "TBA")).toBe("TBA");
  });
});

describe("parsePrice", () => {
  it("treats an empty field as no price", () => {
    expect(parsePrice("  ")).toEqual({ valid: true, value: null });
  });

  it("accepts whole crowns, including 0", () => {
    expect(parsePrice("150")).toEqual({ valid: true, value: 150 });
    expect(parsePrice("0")).toEqual({ valid: true, value: 0 });
  });

  it("rejects negative, decimal and non-numeric input", () => {
    for (const text of ["-5", "12.5", "1e2", "abc"]) {
      expect(parsePrice(text).valid).toBe(false);
    }
  });
});

describe("formatPrice", () => {
  it("writes whole crowns in the current language", () => {
    expect(formatPrice(150, "en")).toBe("150 Kč");
    expect(formatPrice(150, "cs")).toBe("150 Kč");
    expect(formatPrice(1500, "cs")).toBe("1 500 Kč");
  });
});

describe("nextWeekInput", () => {
  // The weekly game keeps its local wall-clock time, so the dates are checked in Prague time.
  const originalZone = process.env.TZ;
  beforeAll(() => { process.env.TZ = "Europe/Prague"; });
  afterAll(() => {
    if (originalZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalZone;
  });

  it("copies the game details and moves the start and end by 7 days", () => {
    const input = nextWeekInput(
      session("old", {
        title: "Friday football",
        location: "Hall 2",
        capacity: 12,
        paymentInfo: "IBAN 123",
        price: 150,
        paymentQr: { id: 9, documentId: "q", url: "/q.png", name: "q" },
        date: "2026-06-05T16:00:00.000Z", // 18:00 in Prague
        endDate: "2026-06-05T17:30:00.000Z",
        players: [player({})],
      }),
    );

    expect(input).toEqual({
      title: "Friday football",
      location: "Hall 2",
      capacity: 12,
      paymentInfo: "IBAN 123",
      price: 150,
      paymentQrId: 9,
      date: "2026-06-12T18:00",
      endDate: "2026-06-12T19:30",
    });
  });

  it("keeps the local time when the clocks go back (24 Oct to 31 Oct)", () => {
    const input = nextWeekInput(
      session("old", { date: "2026-10-24T16:00:00.000Z", endDate: "2026-10-24T17:30:00.000Z" }),
    );

    expect(input.date).toBe("2026-10-31T18:00");
    expect(input.endDate).toBe("2026-10-31T19:30");
  });

  it("keeps the local time when the clocks go forward (23 Mar to 30 Mar)", () => {
    const input = nextWeekInput(
      session("old", { date: "2026-03-23T17:00:00.000Z", endDate: "2026-03-23T18:30:00.000Z" }),
    );

    expect(input.date).toBe("2026-03-30T18:00");
    expect(input.endDate).toBe("2026-03-30T19:30");
  });

  it("keeps a missing end and a missing date missing, and leaves out an empty price", () => {
    const noEnd = nextWeekInput(session("old", { date: "2026-06-05T16:00:00.000Z", price: null }));
    expect(noEnd.endDate).toBeUndefined();
    expect(noEnd.price).toBeUndefined();

    const noDate = nextWeekInput(session("old"));
    expect(noDate.date).toBeUndefined();
    expect(noDate.endDate).toBeUndefined();
  });
});
