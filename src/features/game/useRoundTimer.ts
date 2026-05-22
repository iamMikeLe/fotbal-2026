import { useCallback, useEffect, useRef, useState } from "react";

export type TimerPhase = "idle" | "running" | "paused" | "done";

type Store =
  | { phase: "idle" | "done" }
  | { phase: "running"; endAt: number }
  | { phase: "paused"; remaining: number };

const durKey = (sid: string) => `ftbl_dur:${sid}`;
const timerKey = (sid: string, rid: string) => `ftbl_timer:${sid}:${rid}`;

function save(sid: string, rid: string, s: Store) {
  localStorage.setItem(timerKey(sid, rid), JSON.stringify(s));
}

function load(
  sid: string,
  rid: string,
  dur: number,
): { phase: TimerPhase; remaining: number; endAt?: number } {
  try {
    const raw = localStorage.getItem(timerKey(sid, rid));
    if (!raw) return { phase: "idle", remaining: dur };
    const s: Store = JSON.parse(raw);
    if (s.phase === "running") {
      const rem = Math.ceil((s.endAt - Date.now()) / 1000);
      return rem > 0
        ? { phase: "running", remaining: rem, endAt: s.endAt }
        : { phase: "done", remaining: 0 };
    }
    if (s.phase === "paused") return { phase: "paused", remaining: s.remaining };
    if (s.phase === "done") return { phase: "done", remaining: 0 };
  } catch { /* ignore */ }
  return { phase: "idle", remaining: dur };
}

function notify(roundIndex: number) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("⏰ Time's up!", { body: `Round ${roundIndex} has ended.` });
    }
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch { /* ignore */ }
}

export interface RoundTimerHandle {
  durationSecs: number;
  setDuration: (secs: number) => void;
  remaining: number;
  phase: TimerPhase;
  pause: () => void;
  resume: () => void;
  reset: () => void;
}

export function useRoundTimer(
  sessionId: string,
  roundId: string | null,
  roundIndex: number,
  onExpire: () => void,
): RoundTimerHandle {
  const [durationSecs, setDurState] = useState(() => {
    const v = localStorage.getItem(durKey(sessionId));
    return v ? Math.max(60, parseInt(v, 10)) : 600; // default 10 min
  });

  const setDuration = useCallback((secs: number) => {
    localStorage.setItem(durKey(sessionId), String(secs));
    setDurState(secs);
  }, [sessionId]);

  const [phase, setPhase] = useState<TimerPhase>("idle");
  const [remaining, setRemaining] = useState(durationSecs);
  const endAtRef = useRef<number | null>(null);
  const firedRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  // Restore or auto-start whenever roundId changes.
  const prevRidRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevRidRef.current === roundId) return;
    prevRidRef.current = roundId;
    firedRef.current = false;

    if (!roundId) {
      setPhase("idle");
      setRemaining(durationSecs);
      endAtRef.current = null;
      return;
    }

    const s = load(sessionId, roundId, durationSecs);
    if (s.phase === "idle") {
      // Brand-new round: auto-start and request notification permission.
      const endAt = Date.now() + durationSecs * 1000;
      save(sessionId, roundId, { phase: "running", endAt });
      endAtRef.current = endAt;
      setPhase("running");
      setRemaining(durationSecs);
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
      }
    } else {
      endAtRef.current = s.endAt ?? null;
      setPhase(s.phase);
      setRemaining(s.remaining);
    }
  }, [roundId, sessionId, durationSecs]);

  // Tick every 500 ms while running.
  useEffect(() => {
    if (phase !== "running") return;
    const tick = () => {
      if (!endAtRef.current) return;
      const rem = Math.ceil((endAtRef.current - Date.now()) / 1000);
      if (rem <= 0) {
        setRemaining(0);
        setPhase("done");
        if (roundId) save(sessionId, roundId, { phase: "done" });
        if (!firedRef.current) {
          firedRef.current = true;
          notify(roundIndex);
          onExpireRef.current();
        }
      } else {
        setRemaining(rem);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [phase, roundId, sessionId, roundIndex]);

  const pause = useCallback(() => {
    if (!roundId || phase !== "running") return;
    save(sessionId, roundId, { phase: "paused", remaining });
    endAtRef.current = null;
    setPhase("paused");
  }, [roundId, phase, remaining, sessionId]);

  const resume = useCallback(() => {
    if (!roundId || phase !== "paused") return;
    const endAt = Date.now() + remaining * 1000;
    save(sessionId, roundId, { phase: "running", endAt });
    endAtRef.current = endAt;
    setPhase("running");
  }, [roundId, phase, remaining, sessionId]);

  const reset = useCallback(() => {
    if (!roundId) return;
    save(sessionId, roundId, { phase: "paused", remaining: durationSecs });
    endAtRef.current = null;
    setRemaining(durationSecs);
    setPhase("paused");
  }, [roundId, durationSecs, sessionId]);

  return { durationSecs, setDuration, remaining, phase, pause, resume, reset };
}
