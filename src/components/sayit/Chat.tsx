"use client";

import { useEffect, useRef, useState } from "react";
import type { Message } from "@/lib/sayit/api";

const MAX = 500;

/** "14:05" today, "16 Dec, 14:05" otherwise. */
const when = (iso: string) => {
  const d = new Date(iso);
  const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${time}`;
};

/**
 * One conversation, from either side. `me` is whose bubbles sit on the right.
 * Optional `onPick` lets the owner choose a message to turn into a card.
 */
export function Chat({
  messages,
  me,
  onSend,
  disabled,
  placeholder = "Write something kind…",
  onPick,
}: {
  messages: Message[];
  me: "sender" | "owner";
  onSend?: (text: string) => Promise<void>;
  disabled?: string | null;
  placeholder?: string;
  onPick?: (m: Message) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const submit = async () => {
    const t = text.trim();
    if (t.length < 2 || !onSend) return;
    setBusy(true);
    setError(null);
    try {
      await onSend(t);
      setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex max-h-[55svh] flex-col gap-2 overflow-y-auto rounded-3xl bg-primary-50/60 p-3" aria-live="polite">
        {messages.map((m) => {
          const mine = m.from === me;
          return (
            <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-3xl px-4 py-2.5 text-[15px] leading-snug whitespace-pre-wrap shadow-sm ${
                  mine ? "rounded-br-md bg-secondary-600 text-white" : "rounded-bl-md bg-white text-ink ring-1 ring-primary-100"
                }`}
              >
                <p className="break-words">{m.text}</p>
                <p className={`mt-1 flex items-center gap-1.5 text-[11px] whitespace-nowrap ${mine ? "text-white/70" : "text-ink-soft"}`}>
                  <span>{mine ? "You" : m.from === "sender" ? "Anonymous" : "Them"}</span>
                  <span aria-hidden>·</span>
                  <time dateTime={m.at}>{when(m.at)}</time>
                  {onPick && m.from === "sender" && (
                    <button type="button" onClick={() => onPick(m)} className="ml-auto font-extrabold text-secondary-600 underline-offset-2 hover:underline">
                      Make a card
                    </button>
                  )}
                </p>
              </div>
            </li>
          );
        })}
        <div ref={end} />
      </ol>

      {onSend &&
        (disabled ? (
          <p className="rounded-2xl bg-primary-50 px-4 py-3 text-center text-sm text-ink-soft">{disabled}</p>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <div className="relative">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void submit();
                }}
                rows={2}
                maxLength={MAX}
                placeholder={placeholder}
                aria-label="Your reply"
                className="w-full resize-none rounded-3xl border border-primary-200 bg-white px-4 py-3 pr-24 text-base text-ink outline-none focus:border-secondary-500 focus:ring-4 focus:ring-secondary-500/15"
              />
              <button
                type="submit"
                disabled={busy || text.trim().length < 2}
                className="absolute right-2 bottom-3 rounded-full bg-secondary-600 px-4 py-2 text-sm font-extrabold text-white disabled:opacity-40"
              >
                {busy ? "…" : "Send"}
              </button>
            </div>
            <div className="flex justify-between px-2 text-xs text-ink-soft">
              <span role="alert" className="text-red-600">
                {error}
              </span>
              <span>
                {text.length}/{MAX}
              </span>
            </div>
          </form>
        ))}
    </div>
  );
}
