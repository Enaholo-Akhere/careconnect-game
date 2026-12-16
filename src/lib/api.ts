import { getSession, setSession, type Player, type Session } from "./session";
import type { RoundResult } from "./game/rules";

/**
 * The CareConnect API, served from this site's own /api/v1 (see next.config.ts).
 * Access tokens are short-lived; the refresh token is an httpOnly cookie.
 */
const BASE = "/api/v1";
const GAME = "healthy-plate";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const request = async <T,>(path: string, init: RequestInit = {}, token?: string): Promise<T> => {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(body?.message || "Something went wrong. Please try again.", res.status);
  }
  return body as T;
};

export const post = <T,>(path: string, data?: unknown, token?: string) =>
  request<T>(path, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) }, token);

type AuthResponse = { token: string; data: Player };
const startSession = ({ token, data }: AuthResponse): Session => {
  const session = { token, player: { _id: data._id, name: data.name, email: data.email } };
  setSession(session);
  return session;
};

export const registerPlayer = (input: { name: string; email: string; password: string; marketingOptIn?: boolean }) =>
  post<{ message: string; data: { email: string } }>("/games/auth/register", input);

export const loginWithGoogle = async (credential: string, marketingOptIn = false) =>
  startSession(await post<AuthResponse>("/games/auth/google", { credential, marketingOptIn }));

export const loginWithEmail = async (input: { email: string; password: string }) =>
  startSession(await post<AuthResponse>("/auth/login", input));

export const verifyEmail = (id: string, token: string) =>
  post<{ message: string }>(`/auth/verify-email?${new URLSearchParams({ id, token })}`);

/** Runs a signed-in call, refreshing an expired access token once. */
const authed = async <T,>(call: (token: string) => Promise<T>): Promise<T> => {
  const session = getSession();
  if (!session) throw new ApiError("Please sign in first.", 401);
  try {
    return await call(session.token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    let token: string;
    try {
      ({ token } = await post<{ token: string }>("/auth/refresh-token"));
    } catch {
      setSession(null);
      throw new ApiError("Your session has ended. Please sign in again.", 401);
    }
    setSession({ ...session, token });
    return call(token);
  }
};

export type SavedScore = { best: number; rank: number | null; isPersonalBest: boolean };

export const saveScore = (round: RoundResult) =>
  authed((token) =>
    post<{ data: SavedScore }>(
      `/games/${GAME}/scores`,
      { score: round.score, caught: round.caught, junk: round.junk, bestCombo: round.bestCombo },
      token,
    ).then((r) => r.data),
  );

export type LeaderRow = { rank: number; name: string; score: number };
export const getLeaderboard = (period: "week" | "all" = "week") =>
  request<{ data: LeaderRow[] }>(`/games/${GAME}/leaderboard?period=${period}`).then((r) => r.data);

export const signOut = () => setSession(null);
