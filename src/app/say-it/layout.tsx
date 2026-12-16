import Link from "next/link";
import { BRAND, MAIN_SITE_URL } from "@/lib/site";

/** Shared frame for every Say It page: a light header and footer around a narrow column. */
export default function SayItLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100svh] flex-col bg-gradient-to-b from-secondary-500/10 via-white to-primary-50">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-2">
        <Link href="/say-it" className="flex items-center gap-2 font-black text-ink">
          <span aria-hidden>💌</span>
          <span>
            {BRAND} <span className="text-secondary-600">Say It</span>
          </span>
        </Link>
        <Link href="/say-it/inbox" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-secondary-600 shadow-sm ring-1 ring-secondary-500/20">
          My inbox
        </Link>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-6">{children}</main>
      <footer className="mx-auto w-full max-w-xl space-y-1 px-5 pb-8 text-center text-xs text-ink-soft">
        <p>
          Kind words only. Report anything unkind from your inbox. ·{" "}
          <Link href="/" className="font-bold text-primary-700">
            Play Healthy Plate Catcher
          </Link>
        </p>
        <p>
          <a href={MAIN_SITE_URL} className="font-bold text-primary-700">
            {BRAND}
          </a>{" "}
          · Book a doctor online
        </p>
      </footer>
    </div>
  );
}
