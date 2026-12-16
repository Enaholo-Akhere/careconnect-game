/**
 * What Say It keeps in this browser: the recipient's session (Google sign-in),
 * and, for senders, the secret keys of conversations they started. Senders have
 * no account: lose the key and the conversation is gone for them.
 */
export type SayItProfile = {
  handle: string;
  displayName: string;
  prompt: string;
  paused: boolean;
  emailAlerts: boolean;
  link: string;
};
export type SayItSession = { token: string; name: string; email: string; profile: SayItProfile };
export type SentThread = { key: string; to: string; handle: string; preview: string; at: number };

const KEYS = { session: "sayit:session", sent: "sayit:sent" } as const;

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
    // Private mode or storage full: works for this visit only.
  }
};

export const getSayItSession = () => read<SayItSession>(KEYS.session);
export const setSayItSession = (s: SayItSession | null) => write(KEYS.session, s);

export const getSent = () => read<SentThread[]>(KEYS.sent) ?? [];
export const rememberSent = (t: SentThread) => write(KEYS.sent, [t, ...getSent().filter((x) => x.key !== t.key)].slice(0, 50));
export const forgetSent = (key: string) => write(KEYS.sent, getSent().filter((x) => x.key !== key));
