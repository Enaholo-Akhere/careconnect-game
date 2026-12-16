import { ApiError, post, request } from "@/lib/api";
import { getSayItSession, setSayItSession, type SayItProfile, type SayItSession } from "./session";

export type Message = { id: string; from: "sender" | "owner"; text: string; at: string };
export type PublicProfile = { handle: string; displayName: string; prompt: string; paused: boolean; prompts: string[] };
export type InboxThread = { id: string; prompt?: string; lastText?: string; lastFrom?: "sender" | "owner"; lastMessageAt: string; unread: number };
export type Inbox = { threads: InboxThread[]; total: number; page: number; pages: number };
export type SenderThread = { to: string; handle?: string; prompt?: string; open: boolean; messages: Message[] };
export type OwnerThread = { id: string; prompt?: string; blocked: boolean; messages: Message[] };

type SignInResponse = { token: string; data: { name: string; email: string }; profile: SayItProfile };

/** Signs in with Google. A first sign-in answers 428 until a birth year is sent. */
export const signInWithGoogle = async (credential: string, birthYear?: number): Promise<SayItSession> => {
  const r = await post<SignInResponse>("/sayit/auth/google", { credential, birthYear });
  const session = { token: r.token, name: r.data.name, email: r.data.email, profile: r.profile };
  setSayItSession(session);
  return session;
};

export const signOut = () => setSayItSession(null);

/** Runs a signed-in call, refreshing an expired access token once. */
const authed = async <T,>(call: (token: string) => Promise<T>): Promise<T> => {
  const session = getSayItSession();
  if (!session) throw new ApiError("Please sign in first.", 401);
  try {
    return await call(session.token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    let token: string;
    try {
      ({ token } = await post<{ token: string }>("/auth/refresh-token"));
    } catch {
      setSayItSession(null);
      throw new ApiError("Your session has ended. Please sign in again.", 401);
    }
    setSayItSession({ ...session, token });
    return call(token);
  }
};

const send = <T,>(method: string, path: string, data?: unknown) =>
  authed((token) =>
    request<{ data: T }>(path, { method, body: data === undefined ? undefined : JSON.stringify(data) }, token).then((r) => r.data),
  );

export const getMe = () => send<SayItProfile & { unread: number }>("GET", "/sayit/me");
export const updateMe = async (patch: Partial<Pick<SayItProfile, "handle" | "prompt" | "paused" | "emailAlerts" | "displayName">>) => {
  const profile = await send<SayItProfile>("PATCH", "/sayit/me", patch);
  const s = getSayItSession();
  if (s) setSayItSession({ ...s, profile });
  return profile;
};

export const getInbox = (page = 1) => send<Inbox>("GET", `/sayit/inbox?page=${page}`);
export const getThread = (id: string) => send<OwnerThread>("GET", `/sayit/inbox/${id}`);
export const replyAsOwner = (id: string, text: string) => send<Message>("POST", `/sayit/inbox/${id}/reply`, { text });
export const deleteThread = (id: string) => send<void>("DELETE", `/sayit/inbox/${id}`);
export const blockThread = (id: string) => send<void>("POST", `/sayit/inbox/${id}/block`);
export const reportThread = (id: string, reason?: string) => send<void>("POST", `/sayit/inbox/${id}/report`, { reason });

// Anonymous senders
export const getPublicProfile = (handle: string) =>
  request<{ data: PublicProfile }>(`/sayit/u/${encodeURIComponent(handle)}`).then((r) => r.data);
export const sendAnonymous = (handle: string, text: string, prompt?: string) =>
  post<{ data: { key: string; to: string } }>(`/sayit/u/${encodeURIComponent(handle)}/messages`, { text, prompt }).then((r) => r.data);
export const getSenderThread = (key: string) =>
  request<{ data: SenderThread }>(`/sayit/t/${encodeURIComponent(key)}`).then((r) => r.data);
export const replyAsSender = (key: string, text: string) =>
  post<{ data: Message }>(`/sayit/t/${encodeURIComponent(key)}/replies`, { text }).then((r) => r.data);
