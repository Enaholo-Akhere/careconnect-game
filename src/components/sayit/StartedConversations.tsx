"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSent, type SentThread } from "@/lib/sayit/session";

/** Conversations this browser started as an anonymous sender. */
export function StartedConversations() {
  const [sent, setSent] = useState<SentThread[]>([]);
  useEffect(() => {
    setSent(getSent()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage after hydration
  }, []);
  if (!sent.length) return null;
  return (
    <section aria-labelledby="sent-title" className="space-y-3 rounded-[2rem] bg-white p-6 shadow-lg ring-1 ring-primary-100">
      <h2 id="sent-title" className="text-lg font-black text-ink">
        Conversations you started
      </h2>
      <ul className="space-y-2">
        {sent.map((t) => (
          <li key={t.key}>
            <Link href={`/say-it/t/${t.key}`} className="block rounded-2xl bg-primary-50 px-4 py-3 transition hover:bg-primary-100">
              <span className="block text-sm font-black text-ink">To {t.to}</span>
              <span className="block truncate text-sm text-ink-soft">{t.preview}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
