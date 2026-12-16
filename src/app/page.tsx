import { GameShell } from "@/components/game/GameShell";
import { BRAND, MAIN_SITE_URL } from "@/lib/site";
import { BASE_POINTS, COMBO_STEP, JUNK_PENALTY, MAX_MULTIPLIER, ROUND_SECONDS, TIERS } from "@/lib/game/rules";
import { FAQ, jsonLd } from "@/lib/structuredData";

export default function Home() {
  return (
    <>
      <main>
        <GameShell />

        {/* Server-rendered, so search engines and link previews read it without running the game. */}
        <div className="bg-white">
          <div className="mx-auto max-w-2xl space-y-14 px-6 py-16">
            <section id="how-to-play" aria-labelledby="how-title" className="scroll-mt-6">
              <h2 id="how-title" className="text-2xl font-black text-ink">
                How to play
              </h2>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-ink-soft marker:font-bold marker:text-primary-600">
                <li>Drag your finger (or move your mouse, or press ← →) to slide the plate.</li>
                <li>Catch healthy food: 🥦 🍎 🐟 💧 🥕 🍌 🥑 🍉 🥬 🥚</li>
                <li>Dodge junk food: 🍩 🍟 🥤 🍔 🍬 🍰 🌭</li>
                <li>Score as much as you can in {ROUND_SECONDS} seconds. Things speed up as you go!</li>
              </ol>
            </section>

            <section aria-labelledby="score-title">
              <h2 id="score-title" className="text-2xl font-black text-ink">
                Scoring and titles
              </h2>
              <p className="mt-3 text-ink-soft">
                Each healthy catch is worth {BASE_POINTS} points. Every {COMBO_STEP} healthy catches in a row raise your
                multiplier, up to ×{MAX_MULTIPLIER}. Catching junk costs {JUNK_PENALTY} points and resets your combo.
              </p>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {TIERS.map((t) => (
                  <li key={t.title} className="flex items-center gap-3 rounded-2xl bg-primary-50 px-4 py-3">
                    <span className="text-3xl" aria-hidden>
                      {t.emoji}
                    </span>
                    <span>
                      <strong className="block text-ink">{t.title}</strong>
                      <span className="text-sm text-ink-soft">{t.min === 0 ? "Any score" : `${t.min.toLocaleString("en-US")}+ points`}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="faq-title">
              <h2 id="faq-title" className="text-2xl font-black text-ink">
                Questions
              </h2>
              <div className="mt-4 divide-y divide-primary-100 rounded-2xl ring-1 ring-primary-100">
                {FAQ.map(({ q, a }) => (
                  <details key={q} className="group px-5 py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink">
                      {q}
                      <span className="text-primary-600 transition group-open:rotate-45" aria-hidden>
                        +
                      </span>
                    </summary>
                    <p className="mt-2 text-ink-soft">{a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section aria-labelledby="cc-title" className="rounded-3xl bg-primary-700 p-8 text-white">
              <h2 id="cc-title" className="text-2xl font-black">
                Brought to you by {BRAND}
              </h2>
              <p className="mt-2 text-primary-100">
                Healthy habits matter, and so does a doctor when you need one. Book a video, voice or chat consultation with
                a licensed doctor on {BRAND}.
              </p>
              <a
                href={MAIN_SITE_URL}
                className="mt-5 inline-block rounded-full bg-white px-6 py-3 font-extrabold text-primary-700 transition hover:bg-primary-50"
              >
                Visit {BRAND} →
              </a>
            </section>
          </div>
        </div>
      </main>
      <footer className="bg-white pb-10 text-center text-sm text-ink-soft">
        © {BRAND}. This game is for fun and general wellbeing, not medical advice.
      </footer>
      <script
        type="application/ld+json"
        // Static data from our own constants; < is escaped so it can't close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
