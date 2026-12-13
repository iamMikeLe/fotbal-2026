import { isPastGame } from "./sessions";
import type { Player, Session } from "../types";

export type Debt = { session: Session; player: Player };

export type Debtor = {
  key: string;
  name: string;
  phone?: string | null;
  debts: Debt[];
};

// Group by phone when we have one — the same person may register under slightly
// different names ("Petr", "Petr N."), and the phone is what they confirm with.
// Fall back to the normalized name so phone-less legacy players still collapse.
export function playerGroupKey(p: Player): string {
  const phone = p.phone?.trim();
  return phone ? `phone:${phone}` : `name:${p.name.trim().toLowerCase()}`;
}

function sortDebtsDesc(a: Debt, b: Debt): number {
  const ad = a.session.date ?? a.session.createdAt;
  const bd = b.session.date ?? b.session.createdAt;
  return bd.localeCompare(ad);
}

// Everyone who still owes for at least one past session, worst offenders first.
export function collectDebtors(sessions: Session[]): Debtor[] {
  const byKey = new Map<string, Debtor>();

  for (const session of sessions.filter(isPastGame)) {
    for (const player of session.players ?? []) {
      // Canceled players gave up their spot, and queued ones never got one, so they owe nothing.
      if (player.paid || player.canceled || player.waitlisted) continue;
      const key = playerGroupKey(player);
      const existing = byKey.get(key);
      if (existing) {
        existing.debts.push({ session, player });
      } else {
        byKey.set(key, {
          key,
          name: player.name,
          phone: player.phone,
          debts: [{ session, player }],
        });
      }
    }
  }

  return Array.from(byKey.values())
    .map((d) => ({ ...d, debts: d.debts.sort(sortDebtsDesc) }))
    .sort((a, b) => b.debts.length - a.debts.length || a.name.localeCompare(b.name));
}

// What one person owes: the prices of their unpaid sessions (sessions without a price count 0).
export function debtTotal(debtor: Debtor): number {
  return debtor.debts.reduce((sum, { session }) => sum + (session.price ?? 0), 0);
}

export function totalOwed(debtors: Debtor[]): number {
  return debtors.reduce((sum, debtor) => sum + debtTotal(debtor), 0);
}

export function matchesDebtorQuery(d: Debtor, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return d.name.toLowerCase().includes(q) || (d.phone ?? "").includes(q);
}
