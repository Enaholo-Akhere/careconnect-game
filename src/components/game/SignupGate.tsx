"use client";

import { useRef, useState, type FormEvent } from "react";
import { ApiError, loginWithEmail, loginWithGoogle, registerPlayer } from "@/lib/api";
import { getSignupEmail, setSignupEmail, type Session } from "@/lib/session";
import { GoogleButton } from "./GoogleButton";

type Mode = "signup" | "login" | "check-email";

const input =
  "w-full rounded-2xl border border-primary-200 bg-white px-4 py-3 text-base text-ink outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100";

/**
 * Sign up (Google, or name + email + password with a verified email) or log in
 * to save the round and unlock the share card.
 */
export function SignupGate({
  onSignedIn,
  initialMode = "signup",
  intro,
}: {
  onSignedIn: (s: Session) => void;
  initialMode?: Mode;
  intro?: string;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  // Marketing consent: unticked until they choose it, and asked the same way for Google and email.
  const [optIn, setOptIn] = useState(false);
  // Google's callback is created once, so it reads the latest choice from here.
  const optInRef = useRef(false);
  const [email, setEmail] = useState(() => (typeof window === "undefined" ? "" : getSignupEmail() ?? ""));

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = (credential: string) => run(async () => onSignedIn(await loginWithGoogle(credential, optInRef.current)));

  const onSignup = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim();
    const mail = String(f.get("email") || "").trim();
    const password = String(f.get("password") || "");
    run(async () => {
      try {
        await registerPlayer({ name, email: mail, password, marketingOptIn: optIn });
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          setEmail(mail);
          setMode("login");
          setNotice(err.message);
          return;
        }
        throw err;
      }
      setSignupEmail(mail);
      setEmail(mail);
      setMode("check-email");
    });
  };

  const onLogin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () =>
      onSignedIn(await loginWithEmail({ email: String(f.get("email") || "").trim(), password: String(f.get("password") || "") })),
    );
  };

  if (mode === "check-email") {
    return (
      <div className="space-y-4 text-center" role="status">
        <p className="text-5xl" aria-hidden>📬</p>
        <h3 className="text-xl font-extrabold text-ink">Check your email</h3>
        <p className="text-ink-soft">
          We sent a verification link to <strong className="text-ink">{email}</strong>. Open it on this device and your
          score will be saved, ready to share.
        </p>
        <p className="text-sm text-ink-soft">Can&apos;t find it? Look in spam or promotions.</p>
        <button type="button" className="text-sm font-bold text-primary-700 underline underline-offset-4" onClick={() => setMode("signup")}>
          Use a different email
        </button>
      </div>
    );
  }

  const signup = mode === "signup";
  return (
    <div className="space-y-4">
      {intro && <p className="text-center text-ink-soft">{intro}</p>}

      {signup && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-primary-50 px-4 py-3 text-sm text-ink-soft">
          <input
            type="checkbox"
            checked={optIn}
            onChange={(e) => {
              optInRef.current = e.target.checked;
              setOptIn(e.target.checked);
            }}
            className="mt-0.5 size-5 shrink-0 accent-primary-600"
          />
          <span>Email me health tips, new challenges and CareConnect news. Unsubscribe anytime.</span>
        </label>
      )}

      <GoogleButton onCredential={onGoogle} text={signup ? "signup_with" : "signin_with"} />

      <div className="flex items-center gap-3 text-xs font-semibold tracking-wider text-ink-soft uppercase">
        <span className="h-px flex-1 bg-primary-200" /> or with email <span className="h-px flex-1 bg-primary-200" />
      </div>

      <form onSubmit={signup ? onSignup : onLogin} className="space-y-3" noValidate={false}>
        {signup && (
          <label className="block">
            <span className="sr-only">Your name</span>
            <input name="name" required minLength={2} maxLength={40} autoComplete="name" placeholder="Your name" className={input} />
          </label>
        )}
        <label className="block">
          <span className="sr-only">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="Email"
            defaultValue={email}
            className={input}
          />
        </label>
        <label className="relative block">
          <span className="sr-only">Password</span>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete={signup ? "new-password" : "current-password"}
            placeholder={signup ? "Password (8+ characters)" : "Password"}
            className={`${input} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute inset-y-0 right-3 my-auto h-8 rounded-full px-2 text-sm font-bold text-primary-700"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </label>

        {notice && <p className="rounded-2xl bg-primary-50 px-4 py-3 text-sm text-primary-800">{notice}</p>}
        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-primary-600 px-6 py-3.5 text-base font-extrabold text-white shadow-lg shadow-primary-600/25 transition hover:bg-primary-700 active:translate-y-px disabled:opacity-60"
        >
          {busy ? "Please wait…" : signup ? "Create account & save score" : "Log in & save score"}
        </button>
      </form>

      <p className="text-center text-sm text-ink-soft">
        {signup ? "Already have a CareConnect account?" : "New here?"}{" "}
        <button
          type="button"
          className="font-bold text-primary-700 underline underline-offset-4"
          onClick={() => {
            setMode(signup ? "login" : "signup");
            setError(null);
            setNotice(null);
          }}
        >
          {signup ? "Log in" : "Create an account"}
        </button>
      </p>
    </div>
  );
}
