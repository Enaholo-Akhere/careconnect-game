import type { RoundResult } from "./game/rules";

/**
 * What the game keeps in localStorage: the signed-in player, a finished round
 * waiting to be saved (it survives the trip to the email inbox and back), the
 * email they signed up with, and their best score on this device.
 */
export type Player = { _id: string; name: string; email: string };
export type Session = { token: string; player: Player };

const KEYS = {
  session: "hpc:session",
  pending: "hpc:pending-round",
  email: "hpc:signup-email",
  best: "hpc:device-best",
} as const;

const read = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or storage full: the game still works for this visit.
  }
};

export const getSession = () => read<Session>(KEYS.session);
export const setSession = (s: Session | null) => write(KEYS.session, s);

/** A round waiting to be saved, for up to a day (the verification link's lifetime). */
type Pending = RoundResult & { at: number };
const DAY = 24 * 60 * 60 * 1000;
export const getPendingRound = (): RoundResult | null => {
  const p = read<Pending>(KEYS.pending);
  if (!p || Date.now() - p.at > DAY) return null;
  return { score: p.score, caught: p.caught, junk: p.junk, missed: p.missed, bestCombo: p.bestCombo };
};
export const setPendingRound = (r: RoundResult | null) => write(KEYS.pending, r ? { ...r, at: Date.now() } : null);

export const getSignupEmail = () => read<string>(KEYS.email);
export const setSignupEmail = (email: string | null) => write(KEYS.email, email);

export const getDeviceBest = () => read<number>(KEYS.best) ?? 0;
/** Records a score; returns true when it beats this device's best. */
export const recordDeviceBest = (score: number) => {
  const best = getDeviceBest();
  if (score > best) write(KEYS.best, score);
  return score > best && best > 0;
};
