"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getSenderThread, replyAsSender, type SenderThread } from "@/lib/sayit/api";
import { usePoll } from "@/lib/sayit/usePoll";
import { Chat } from "./Chat";

/** The sender's side of a conversation, opened with their secret key. */
export function SenderThreadView() {
  const { key } = useParams<{ key: string }>();
  const [thread, setThread] = useState<SenderThread | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setThread(await getSenderThread(key));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't open this conversation.");
    }
  }, [key]);
  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- first load
  }, [load]);
  usePoll(load, 10_000, Boolean(thread?.open));

  if (error && !thread) {
    return (
      <div className="space-y-4 rounded-[2rem] bg-white p-8 text-center shadow-xl ring-1 ring-primary-100">
        <p className="font-bold text-ink">{error}</p>
        <Link href="/say-it" className="inline-block rounded-full bg-secondary-600 px-6 py-3 font-extrabold text-white">
          Go to Say It
        </Link>
      </div>
    );
  }
  if (!thread) return <p className="py-20 text-center text-ink-soft">Opening…</p>;

  return (
    <div className="space-y-4 rounded-[2rem] bg-white p-5 shadow-xl ring-1 ring-primary-100 sm:p-7">
      <div className="text-center">
        <p className="text-xs font-bold tracking-widest text-ink-soft uppercase">Anonymous conversation with</p>
        <h1 className="text-2xl font-black text-ink">{thread.to} 💌</h1>
        {thread.prompt && <p className="mt-1 text-sm font-bold text-secondary-600">“{thread.prompt}”</p>}
      </div>
      {thread.open ? (
        <Chat
          messages={thread.messages}
          me="sender"
          placeholder={`Reply to ${thread.to}…`}
          onSend={async (text) => {
            await replyAsSender(key, text);
            await load();
          }}
        />
      ) : (
        <p className="rounded-2xl bg-primary-50 px-4 py-4 text-center text-ink-soft">This conversation has been closed.</p>
      )}
      <p className="text-center text-xs text-ink-soft">They can&apos;t see who you are. Anyone with this page&apos;s address can read it, so keep it to yourself.</p>
      <Link href="/say-it/inbox" className="block rounded-full bg-secondary-600 px-6 py-3.5 text-center font-extrabold text-white">
        Get your own link 💌
      </Link>
    </div>
  );
}
