"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID } from "@/lib/site";

type GsiResponse = { credential: string };
type Gsi = {
  accounts: {
    id: {
      initialize: (o: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};
declare global {
  interface Window {
    google?: Gsi;
  }
}

let loading: Promise<Gsi> | null = null;
/** Google's sign-in script, fetched only when a sign-in button is first shown. */
const loadGsi = () =>
  (loading ??= new Promise<Gsi>((resolve, reject) => {
    if (window.google?.accounts) return resolve(window.google);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("Google sign-in failed to load")));
    s.onerror = () => {
      loading = null;
      reject(new Error("Google sign-in failed to load"));
    };
    document.head.appendChild(s);
  }));

export function GoogleButton({
  onCredential,
  text = "continue_with",
}: {
  onCredential: (credential: string) => void;
  text?: "signup_with" | "signin_with" | "continue_with";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    cb.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGsi()
      .then((google) => {
        if (cancelled || !ref.current) return;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (r: GsiResponse) => cb.current(r.credential),
          // The classic popup: works where the browser blocks FedCM, and shows a
          // readable error (e.g. origin_mismatch) when the client is misconfigured.
          ux_mode: "popup",
        });
        google.accounts.id.renderButton(ref.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text,
          logo_alignment: "center",
          width: Math.min(ref.current.clientWidth || 320, 400),
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) {
    return <p className="rounded-full border border-dashed border-primary-300 px-4 py-2.5 text-center text-sm text-ink-soft">Google sign-in isn&apos;t set up yet. Use your email below.</p>;
  }
  if (failed) {
    return <p className="text-center text-sm text-ink-soft">Google sign-in couldn&apos;t load. Check your connection, or use your email below.</p>;
  }
  return <div ref={ref} className="flex min-h-11 w-full justify-center" />;
}
