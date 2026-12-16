import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/site";
import { StartedConversations } from "@/components/sayit/StartedConversations";

const description =
  "Get your own link and let friends send you kind, anonymous messages. Reply in a private chat and share your favourites to WhatsApp Status. Free, by CareConnect.";

export const metadata: Metadata = {
  title: { absolute: `Say It – Kind anonymous messages | ${BRAND}` },
  description,
  alternates: { canonical: "/say-it" },
  openGraph: { title: `${BRAND} – Say It 💌`, description, url: "/say-it" },
  twitter: { card: "summary_large_image", title: `${BRAND} – Say It 💌`, description },
};

const STEPS = [
  ["🔗", "Get your link", "Sign in with Google and get a link like careconnect…/say-it/you."],
  ["📲", "Share it", "Post it on your WhatsApp Status and let friends know."],
  ["💌", "Read kind words", "Messages arrive anonymously. Reply in a private chat."],
  ["🖼️", "Share the love", "Turn a favourite message into a beautiful Status card."],
] as const;

export default function Page() {
  return (
    <div className="space-y-8">
      <section className="space-y-5 pt-4 text-center">
        <p className="mx-auto w-fit rounded-full bg-secondary-500/15 px-4 py-1.5 text-xs font-black tracking-widest text-secondary-600 uppercase">
          Free · Anonymous · Kind words only
        </p>
        <h1 className="text-4xl leading-tight font-black text-ink sm:text-5xl">
          Let your friends <span className="text-secondary-600">say it</span>, kindly 💌
        </h1>
        <p className="mx-auto max-w-md text-lg text-ink-soft">
          Get anonymous messages of encouragement, appreciation and love from the people who know you best.
        </p>
        <Link
          href="/say-it/inbox"
          className="inline-block rounded-full bg-gradient-to-r from-secondary-600 to-primary-600 px-8 py-4 text-lg font-extrabold text-white shadow-lg shadow-secondary-600/30 transition hover:brightness-110"
        >
          Get my link 💌
        </Link>
        <p className="text-xs text-ink-soft">Sign in with Google · for ages 15+</p>
      </section>

      <StartedConversations />

      <section aria-labelledby="how-title" className="space-y-3">
        <h2 id="how-title" className="text-xl font-black text-ink">
          How it works
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map(([emoji, title, text]) => (
            <li key={title} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-primary-100">
              <p className="text-3xl" aria-hidden>
                {emoji}
              </p>
              <p className="mt-2 font-black text-ink">{title}</p>
              <p className="mt-1 text-sm text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="safe-title" className="space-y-2 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-primary-100">
        <h2 id="safe-title" className="text-xl font-black text-ink">
          Safe by design
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
          <li>Messages are checked for unkind words, threats and contact details before they arrive.</li>
          <li>Delete, block or report any message from your inbox.</li>
          <li>Pause your link any time.</li>
          <li>Senders stay anonymous to you. CareConnect keeps their IP address and approximate location for 90 days, only to deal with reports.</li>
        </ul>
      </section>
    </div>
  );
}
