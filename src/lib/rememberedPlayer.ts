const REMEMBERED_PLAYER_KEY = "rememberedPlayer";

export type RememberedPlayer = { name: string; phone: string };

// Only the name and phone the player typed into the register form, kept on this device.
// Storage can be blocked (private mode, policy), so every access is guarded.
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
      return { name: value.name, phone: value.phone };
    }
    return null;
  } catch {
    return null;
  }
}

export function rememberPlayer(player: RememberedPlayer) {
  try {
    localStorage.setItem(REMEMBERED_PLAYER_KEY, JSON.stringify({ name: player.name, phone: player.phone }));
  } catch {
    // storage blocked: the form just won't be pre-filled next time
  }
}

export function forgetPlayer() {
  try {
    localStorage.removeItem(REMEMBERED_PLAYER_KEY);
  } catch {
    // storage blocked: nothing was saved
  }
}
