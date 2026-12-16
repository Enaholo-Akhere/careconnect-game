import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmail } from "./VerifyEmail";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
  alternates: { canonical: "/verify-email" },
};

export default function Page() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-gradient-to-b from-primary-50 to-white px-5 py-10">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-xl ring-1 ring-primary-100">
        {/* The link's id and token are only known at request time. */}
        <Suspense fallback={<p className="text-center text-ink-soft">Checking your link…</p>}>
          <VerifyEmail />
        </Suspense>
      </div>
    </main>
  );
}
