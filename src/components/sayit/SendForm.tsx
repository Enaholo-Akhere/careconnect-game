"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { getPublicProfile, sendAnonymous, type PublicProfile } from "@/lib/sayit/api";
import { rememberSent } from "@/lib/sayit/session";
import { BlurFade } from "@/components/ui/blur-fade";
import { ShimmerButton } from "@/components/ui/shimmer-button";

const MAX = 500;

/** The page a friend's link opens: write them something kind, anonymously. */
export function SendForm() {
  const { handle } = useParams<{ handle: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentKey, setSentKey] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getPublicProfile(handle)
      .then((p) => {
        if (!live) return;
        setProfile(p);
        setPrompt(p.prompt);
      })
      .catch((e) => live && setMissing(e instanceof ApiError && e.status === 404 ? "This Say It link doesn't exist." : "Couldn't load this link. Check your connection and try again."));
    return () => {
      live = false;
    };
  }, [handle]);

  const send = async () => {
    if (!profile || text.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const { key } = await sendAnonymous(profile.handle, text.trim(), prompt || undefined);
      rememberSent({ key, to: profile.displayName, handle: profile.handle, preview: text.trim().slice(0, 80), at: Date.now() });
      setSentKey(key);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (missing) {
    return (
      <div className="space-y-4 rounded-[2rem] bg-white p-8 text-center shadow-xl ring-1 ring-primary-100">
        <p className="text-5xl" aria-hidden>
          🔍
        </p>
        <p className="font-bold text-ink">{missing}</p>
        <Link href="/say-it/inbox" className="inline-block rounded-full bg-secondary-600 px-6 py-3 font-extrabold text-white">
          Get your own link 💌
        </Link>
      </div>
    );
  }
  if (!profile) return <p className="py-20 text-center text-ink-soft">Loading…</p>;

  if (sentKey) {
    return (
      <BlurFade blur="0px">
        <div className="space-y-5 rounded-[2rem] bg-white p-8 text-center shadow-xl ring-1 ring-primary-100">
          <p className="text-6xl" aria-hidden>
            💜
          </p>
          <div>
            <h1 className="text-2xl font-black text-ink">Sent anonymously!</h1>
            <p className="mt-2 text-ink-soft">
              {profile.displayName} can reply without knowing who you are. Follow the conversation to see their answer; it&apos;s also saved on this
              phone under “Conversations you started”.
            </p>
          </div>
          <Link href={`/say-it/t/${sentKey}`} className="block rounded-full bg-white px-6 py-3.5 font-extrabold text-secondary-600 ring-1 ring-secondary-500/30">
            Follow the conversation
          </Link>
          <ShimmerButton
            onClick={() => router.push("/say-it/inbox")}
            background="linear-gradient(135deg,#7f52f5,#0b6f67)"
            className="w-full py-4 text-base font-extrabold"
          >
            Get your own link 💌
          </ShimmerButton>
          <button
            type="button"
            onClick={() => {
              setSentKey(null);
              setText("");
            }}
            className="text-sm font-bold text-ink-soft"
          >
            Send another message
          </button>
        </div>
      </BlurFade>
    );
  }

  return (
    <BlurFade blur="0px">
      <div className="space-y-5 rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-primary-100 sm:p-8">
        <div className="text-center">
          <p className="text-5xl" aria-hidden>
            💌
          </p>
          <h1 className="mt-2 text-2xl font-black text-ink">Say something kind to {profile.displayName}</h1>
          <p className="mt-1 text-sm text-ink-soft">They won&apos;t know it&apos;s you.</p>
        </div>

        {profile.paused ? (
          <p className="rounded-2xl bg-primary-50 px-4 py-4 text-center text-ink-soft">{profile.displayName} isn&apos;t receiving messages right now.</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <fieldset>
              <legend className="mb-2 text-xs font-bold tracking-wider text-ink-soft uppercase">Pick a prompt</legend>
              <div className="flex flex-wrap gap-2">
                {[...new Set([profile.prompt, ...profile.prompts])].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrompt(p)}
                    aria-pressed={prompt === p}
                    className={`rounded-full px-3 py-2 text-sm font-bold transition ${
                      prompt === p ? "bg-secondary-600 text-white" : "bg-primary-50 text-ink hover:bg-primary-100"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className="sr-only">Your message</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX))}
                rows={5}
                maxLength={MAX}
                placeholder={prompt ? `${prompt}…` : "Write something kind…"}
                className="w-full resize-none rounded-3xl border border-primary-200 bg-white px-4 py-3 text-base text-ink outline-none focus:border-secondary-500 focus:ring-4 focus:ring-secondary-500/15"
              />
              <span className="mt-1 flex justify-between px-2 text-xs text-ink-soft">
                <span>Kind words only · no phone numbers or links</span>
                <span>
                  {text.length}/{MAX}
                </span>
              </span>
            </label>
            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </p>
            )}
            <ShimmerButton
              type="submit"
              disabled={busy || text.trim().length < 2}
              background="linear-gradient(135deg,#7f52f5,#0b6f67)"
              className="w-full py-4 text-base font-extrabold"
            >
              {busy ? "Sending…" : "Send anonymously 💜"}
            </ShimmerButton>
            <p className="text-center text-xs leading-relaxed text-ink-soft">
              Your name is never shown. For safety, CareConnect records the IP address and approximate location of each message; only our
              safety team can see them, and they&apos;re deleted after 90 days. For ages 15+.
            </p>
          </form>
        )}
      </div>
    </BlurFade>
  );
}
