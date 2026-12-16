import type { Metadata } from "next";
import { Suspense } from "react";
import { SendForm } from "@/components/sayit/SendForm";

export const metadata: Metadata = {
  title: { absolute: "Send a kind anonymous message 💌 | CareConnect Say It" },
  description: "Write something kind. They won't know it's you.",
  robots: { index: false, follow: false },
  openGraph: { title: "Send me a kind anonymous message 💌", description: "They won't know it's you. CareConnect – Say It." },
};

export default function Page() {
  return (
    // The handle is only known at request time.
    <Suspense fallback={<p className="py-20 text-center text-ink-soft">Loading…</p>}>
      <SendForm />
    </Suspense>
  );
}
