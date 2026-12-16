"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { verifyEmail } from "@/lib/api";
import { getPendingRound } from "@/lib/session";
import { SignupGate } from "@/components/game/SignupGate";

type State = { kind: "checking" } | { kind: "verified"; message: string } | { kind: "failed"; message: string };

/**
 * Where the verification email lands. Confirms the email, then asks the player
 * to log in once; back on the game, their waiting round is saved and shareable.
 */
export function VerifyEmail() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("userId") || params.get("id") || "";
  const token = params.get("token") || "";
  const [state, setState] = useState<State>(() =>
    id && token
      ? { kind: "checking" }
      : { kind: "failed", message: "This verification link is incomplete. Open the latest email we sent you." },
  );
  // Only read after the link is checked, which happens in the browser.
  const [hasPending] = useState(() => typeof window !== "undefined" && Boolean(getPendingRound()));
  const started = useRef(false);

  useEffect(() => {
    // Verify once, even if React runs the effect twice in development.
    if (started.current || !id || !token) return;
    started.current = true;
    verifyEmail(id, token)
      .then(({ message }) => setState({ kind: "verified", message }))
      .catch((e: Error) => setState({ kind: "failed", message: e.message }));
  }, [id, token]);

  if (state.kind === "checking") {
    return (
      <p className="text-center text-ink-soft" role="status">
        Verifying your email…
      </p>
    );
  }

  if (state.kind === "failed") {
    return (
      <div className="space-y-4 text-center">
        <p className="text-5xl" aria-hidden>
          😕
        </p>
        <h1 className="text-xl font-black text-ink">We couldn&apos;t verify that link</h1>
        <p className="text-ink-soft" role="alert">
          {state.message}
        </p>
        <Link href="/" className="inline-block rounded-full bg-primary-600 px-6 py-3 font-extrabold text-white">
          Back to the game
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2 text-center">
        <p className="text-5xl" aria-hidden>
          ✅
        </p>
        <h1 className="text-2xl font-black text-ink">Email verified!</h1>
        <p className="text-ink-soft">
          {hasPending ? "Log in once to save your score and get your share card." : "Log in to save your scores."}
        </p>
      </div>
      <SignupGate initialMode="login" onSignedIn={() => router.replace("/")} />
    </div>
  );
}
