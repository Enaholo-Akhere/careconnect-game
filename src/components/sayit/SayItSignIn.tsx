"use client";

import { useState } from "react";
import { GoogleButton } from "@/components/game/GoogleButton";
import { ApiError } from "@/lib/api";
import { signInWithGoogle } from "@/lib/sayit/api";
import type { SayItSession } from "@/lib/sayit/session";

const NOTICE = "By continuing you'll get CareConnect health tips by email. Unsubscribe anytime.";
const MIN_AGE = 15;

/**
 * Google-only sign-in. A first-timer is asked their birth year (Say It is for
 * 15 and over) using the same Google credential, so they don't sign in twice.
 */
export function SayItSignIn({ onSignedIn }: { onSignedIn: (s: SayItSession) => void }) {
  const [credential, setCredential] = useState<string | null>(null);
  const [year, setYear] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const thisYear = new Date().getFullYear();

  const attempt = async (cred: string, birthYear?: number) => {
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await signInWithGoogle(cred, birthYear));
    } catch (e) {
      if (e instanceof ApiError && e.status === 428) setCredential(cred);
      else {
        setError(e instanceof Error ? e.message : "Sign-in failed. Please try again.");
        if (e instanceof ApiError && e.status === 403) setCredential(null);
      }
    } finally {
      setBusy(false);
    }
  };

  if (credential) {
    const n = Number(year);
    const valid = year.length === 4 && n <= thisYear && n >= thisYear - 110;
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) void attempt(credential, n);
        }}
      >
        <div className="text-center">
          <p className="text-lg font-black text-ink">One last thing 🎂</p>
          <p className="mt-1 text-sm text-ink-soft">What year were you born? Say It is for people aged {MIN_AGE} and over.</p>
        </div>
        <label className="block">
          <span className="sr-only">Birth year</span>
          <input
            inputMode="numeric"
            autoComplete="bday-year"
            placeholder={`e.g. ${thisYear - 22}`}
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className="w-full rounded-2xl border border-primary-200 bg-white px-4 py-3 text-center text-xl font-bold tracking-widest text-ink outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
            autoFocus
          />
        </label>
        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={!valid || busy}
          className="w-full rounded-full bg-secondary-600 px-6 py-3.5 font-extrabold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          {busy ? "Creating your link…" : "Create my link 💌"}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <GoogleButton onCredential={(c) => void attempt(c)} text="continue_with" />
      {busy && (
        <p className="text-center text-sm text-ink-soft" role="status">
          Signing you in…
        </p>
      )}
      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-center text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <p className="text-center text-xs leading-relaxed text-ink-soft">
        {NOTICE} We record the IP address and approximate location you sign in from. For ages {MIN_AGE}+.
      </p>
    </div>
  );
}
