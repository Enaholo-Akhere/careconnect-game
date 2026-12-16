"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import {
  blockThread, deleteThread, getInbox, getMe, getThread, replyAsOwner, reportThread, signOut, updateMe,
  type InboxThread, type Message, type OwnerThread,
} from "@/lib/sayit/api";
import { getSayItSession, type SayItProfile, type SayItSession } from "@/lib/sayit/session";
import { PROMPTS } from "@/lib/sayit/prompts";
import { usePoll } from "@/lib/sayit/usePoll";
import { sayItLink, whatsappLinkFor } from "@/lib/sayit/card";
import { BlurFade } from "@/components/ui/blur-fade";
import { Chat } from "./Chat";
import { CardPanel } from "./CardPanel";
import { SayItSignIn } from "./SayItSignIn";

const ago = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

export function InboxApp() {
  const [session, setSession] = useState<SayItSession | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setSession(getSayItSession()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage after hydration
    setChecked(true);
  }, []);

  if (!checked) return <p className="py-20 text-center text-ink-soft">Loading…</p>;

  if (!session) {
    return (
      <BlurFade blur="0px">
        <div className="space-y-5 rounded-[2rem] bg-white p-7 text-center shadow-xl ring-1 ring-primary-100">
          <p className="text-5xl" aria-hidden>
            💌
          </p>
          <div>
            <h1 className="text-2xl font-black text-ink">Get your Say It link</h1>
            <p className="mt-2 text-ink-soft">Friends send you kind, anonymous messages. You read them, reply, and share your favourites to WhatsApp Status.</p>
          </div>
          <SayItSignIn onSignedIn={setSession} />
        </div>
      </BlurFade>
    );
  }

  return (
    <SignedIn
      session={session}
      onSignOut={() => {
        signOut();
        setSession(null);
      }}
    />
  );
}

function SignedIn({ session, onSignOut }: { session: SayItSession; onSignOut: () => void }) {
  const [profile, setProfile] = useState<SayItProfile>(session.profile);
  const [threads, setThreads] = useState<InboxThread[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const [me, box] = await Promise.all([getMe(), getInbox()]);
      setProfile(me);
      setThreads(box.threads);
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onSignOut();
      else setError(e instanceof Error ? e.message : "Couldn't load your messages.");
    }
  }, [onSignOut]);

  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- first load
  }, [load]);
  usePoll(load, 10_000, !openId);

  const link = sayItLink(profile.handle);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy your link", link);
    }
  };

  if (openId) {
    return (
      <ThreadView
        id={openId}
        handle={profile.handle}
        onBack={() => {
          setOpenId(null);
          void load();
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <BlurFade blur="0px">
        <section className="space-y-4 rounded-[2rem] bg-gradient-to-br from-secondary-600 to-primary-700 p-6 text-white shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-widest text-white/70 uppercase">Your Say It link</p>
              <h1 className="mt-1 text-2xl font-black">Hi {profile.displayName} 👋</h1>
            </div>
            <button type="button" onClick={() => setSettings((s) => !s)} className="rounded-full bg-white/15 px-3 py-2 text-sm font-bold" aria-expanded={settings}>
              ⚙️ Settings
            </button>
          </div>
          <p className="rounded-2xl bg-white/15 px-4 py-3 font-bold break-all">{link.replace(/^https?:\/\//, "")}</p>
          {profile.paused && <p className="rounded-2xl bg-accent px-4 py-2 text-sm font-bold text-ink">Paused: nobody can send you messages until you turn this back on.</p>}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={whatsappLinkFor(profile.handle)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#25D366] px-4 py-3 text-center text-sm font-extrabold text-white"
            >
              Share on WhatsApp
            </a>
            <button type="button" onClick={copy} className="rounded-full bg-white px-4 py-3 text-sm font-extrabold text-secondary-600">
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
        </section>
      </BlurFade>

      {settings && <Settings profile={profile} onSaved={setProfile} onSignOut={onSignOut} />}

      <section aria-labelledby="inbox-title" className="space-y-3">
        <h2 id="inbox-title" className="px-1 text-lg font-black text-ink">
          Messages
        </h2>
        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {threads === null ? (
          <p className="py-8 text-center text-ink-soft">Loading your messages…</p>
        ) : threads.length === 0 ? (
          <div className="rounded-[2rem] bg-white p-8 text-center ring-1 ring-primary-100">
            <p className="text-4xl" aria-hidden>
              📭
            </p>
            <p className="mt-2 font-bold text-ink">No messages yet</p>
            <p className="mt-1 text-sm text-ink-soft">Share your link on WhatsApp Status and kind words will start arriving.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {threads.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(t.id)}
                  className="flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-left shadow-sm ring-1 ring-primary-100 transition hover:ring-secondary-500/40"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary-500/15 text-2xl" aria-hidden>
                    {t.unread ? "💌" : "✉️"}
                  </span>
                  <span className="min-w-0 flex-1">
                    {t.prompt && <span className="block truncate text-xs font-bold text-secondary-600">{t.prompt}</span>}
                    <span className={`block truncate ${t.unread ? "font-black text-ink" : "text-ink-soft"}`}>
                      {t.lastFrom === "owner" ? "You: " : ""}
                      {t.lastText}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-xs text-ink-soft">{ago(t.lastMessageAt)}</span>
                    {t.unread > 0 && (
                      <span className="rounded-full bg-secondary-600 px-2 py-0.5 text-xs font-black text-white" aria-label={`${t.unread} unread`}>
                        {t.unread}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ThreadView({ id, handle, onBack }: { id: string; handle: string; onBack: () => void }) {
  const [thread, setThread] = useState<OwnerThread | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<Message | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "block" | "report" | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      setThread(await getThread(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't open this conversation.");
    }
  }, [id]);
  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect -- first load
  }, [load]);
  usePoll(load, 10_000);

  const act = async () => {
    try {
      if (confirm === "delete") await deleteThread(id);
      if (confirm === "block") await blockThread(id);
      if (confirm === "report") await reportThread(id, reason.trim() || undefined);
      onBack();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  // The owner's first reply after the chosen message, offered on the card.
  const replyFor = (m: Message) => {
    if (!thread) return undefined;
    const i = thread.messages.findIndex((x) => x.id === m.id);
    return thread.messages.slice(i + 1).find((x) => x.from === "owner")?.text;
  };
  const firstFromSender = thread?.messages.find((m) => m.from === "sender");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-sm ring-1 ring-primary-100">
          ← Inbox
        </button>
        {firstFromSender && (
          <button type="button" onClick={() => setCard(firstFromSender)} className="rounded-full bg-secondary-600 px-4 py-2 text-sm font-extrabold text-white">
            Share as card 📲
          </button>
        )}
      </div>

      {thread?.prompt && <p className="text-center text-sm font-bold text-secondary-600">“{thread.prompt}”</p>}
      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {thread ? (
        <Chat
          messages={thread.messages}
          me="owner"
          placeholder="Reply to them…"
          disabled={thread.blocked ? "You blocked this person." : null}
          onSend={async (text) => {
            await replyAsOwner(id, text);
            await load();
          }}
          onPick={setCard}
        />
      ) : (
        !error && <p className="py-8 text-center text-ink-soft">Opening…</p>
      )}

      <div className="flex flex-wrap justify-center gap-2 pt-2 text-sm">
        <button type="button" onClick={() => setConfirm("delete")} className="rounded-full px-3 py-2 font-bold text-ink-soft hover:bg-primary-50">
          🗑️ Delete
        </button>
        <button type="button" onClick={() => setConfirm("block")} className="rounded-full px-3 py-2 font-bold text-ink-soft hover:bg-primary-50">
          🚫 Block sender
        </button>
        <button type="button" onClick={() => setConfirm("report")} className="rounded-full px-3 py-2 font-bold text-red-600 hover:bg-red-50">
          ⚠️ Report
        </button>
      </div>

      {confirm && (
        <div className="space-y-3 rounded-3xl bg-white p-5 shadow-lg ring-1 ring-primary-100" role="alertdialog" aria-label="Confirm">
          <p className="font-bold text-ink">
            {confirm === "delete" && "Delete this conversation? You won't see it again."}
            {confirm === "block" && "Block this sender? They won't be able to message you again, and this conversation is removed."}
            {confirm === "report" && "Report this to CareConnect? We'll review it, and the sender is blocked from messaging you."}
          </p>
          {confirm === "report" && (
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, 300))}
              rows={2}
              placeholder="What's wrong? (optional)"
              className="w-full resize-none rounded-2xl border border-primary-200 px-4 py-3 text-base outline-none focus:border-secondary-500"
            />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirm(null)} className="flex-1 rounded-full bg-primary-50 px-4 py-3 font-bold text-ink">
              Cancel
            </button>
            <button type="button" onClick={act} className="flex-1 rounded-full bg-red-600 px-4 py-3 font-extrabold text-white">
              {confirm === "delete" ? "Delete" : confirm === "block" ? "Block" : "Report"}
            </button>
          </div>
        </div>
      )}

      {card && thread && (
        <CardPanel message={card.text} reply={replyFor(card)} prompt={thread.prompt} handle={handle} onClose={() => setCard(null)} />
      )}
    </div>
  );
}

function Settings({ profile, onSaved, onSignOut }: { profile: SayItProfile; onSaved: (p: SayItProfile) => void; onSignOut: () => void }) {
  const [handle, setHandle] = useState(profile.handle);
  const [prompt, setPrompt] = useState(profile.prompt);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (patch: Parameters<typeof updateMe>[0]) => {
    setBusy(true);
    setMsg(null);
    try {
      onSaved(await updateMe(patch));
      setMsg({ ok: true, text: "Saved ✓" });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Couldn't save." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-[2rem] bg-white p-6 shadow-lg ring-1 ring-primary-100" aria-label="Settings">
      <label className="block">
        <span className="mb-1 block text-xs font-bold tracking-wider text-ink-soft uppercase">Your link</span>
        <div className="flex gap-2">
          <span className="flex items-center rounded-2xl bg-primary-50 px-3 text-sm text-ink-soft">/say-it/</span>
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))}
            className="min-w-0 flex-1 rounded-2xl border border-primary-200 px-3 py-2.5 text-base outline-none focus:border-secondary-500"
            aria-label="Link name"
          />
          <button
            type="button"
            disabled={busy || handle === profile.handle || handle.length < 3}
            onClick={() => save({ handle })}
            className="rounded-2xl bg-secondary-600 px-4 font-bold text-white disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-bold tracking-wider text-ink-soft uppercase">What friends see first</span>
        <select
          value={prompt}
          onChange={(e) => {
            setPrompt(e.target.value);
            void save({ prompt: e.target.value });
          }}
          className="w-full rounded-2xl border border-primary-200 bg-white px-3 py-3 text-base outline-none focus:border-secondary-500"
        >
          {[...new Set([profile.prompt, ...PROMPTS])].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <Toggle label="Receive new messages" checked={!profile.paused} onChange={(v) => save({ paused: !v })} />
      <Toggle label="Email me when messages arrive" checked={profile.emailAlerts} onChange={(v) => save({ emailAlerts: v })} />
      {msg && (
        <p className={`text-sm ${msg.ok ? "text-primary-700" : "text-red-600"}`} role="status">
          {msg.text}
        </p>
      )}
      <div className="flex items-center justify-between border-t border-primary-100 pt-4 text-sm">
        <Link href="/say-it" className="font-bold text-secondary-600">
          About Say It
        </Link>
        <button type="button" onClick={onSignOut} className="font-bold text-ink-soft">
          Sign out
        </button>
      </div>
    </section>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span className="font-bold text-ink">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-7 w-12 rounded-full bg-primary-100 transition peer-checked:bg-secondary-600 peer-focus-visible:ring-4 peer-focus-visible:ring-secondary-500/30 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

