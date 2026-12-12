const REMEMBERED_PLAYER_KEY = "rememberedPlayer";

// The name and phone typed into the register form, and the documentIds of the registrations made
// from this device (so only those rows are treated as the player's own).
export type RememberedPlayer = { name: string; phone: string; playerIds: string[] };

// Kept on this device only. Storage can be blocked (private mode, policy), so every access is guarded.
export function readRememberedPlayer(): RememberedPlayer | null {
  try {
    const raw = localStorage.getItem(REMEMBERED_PLAYER_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" && value !== null &&
      "name" in value && typeof value.name === "string" &&
      "phone" in value && typeof value.phone === "string"
    ) {
      // Data saved before the ids were kept has none.
      const playerIds = "playerIds" in value && Array.isArray(value.playerIds)
        ? value.playerIds.filter((id): id is string => typeof id === "string")
        : [];
      return { name: value.name, phone: value.phone, playerIds };
    }
    return null;
  } catch {
    return null;
  }
}

// Saves the latest name and phone and adds the registration's documentId to the list.
export function rememberPlayer(player: { name: string; phone: string }, playerId: string): RememberedPlayer {
  const saved = {
    name: player.name,
    phone: player.phone,
    playerIds: [...(readRememberedPlayer()?.playerIds ?? []), playerId],
  };
  try {
    localStorage.setItem(REMEMBERED_PLAYER_KEY, JSON.stringify(saved));
  } catch {
    // storage blocked: the form just won't be pre-filled next time
  }
  return saved;
}

export function forgetPlayer() {
  try {
    localStorage.removeItem(REMEMBERED_PLAYER_KEY);
  } catch {
    // storage blocked: nothing was saved
  }
}
