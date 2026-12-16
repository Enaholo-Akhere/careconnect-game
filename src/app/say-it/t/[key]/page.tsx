import type { Metadata } from "next";
import { Suspense } from "react";
import { SenderThreadView } from "@/components/sayit/SenderThreadView";

export const metadata: Metadata = {
  title: { absolute: "Your anonymous conversation | CareConnect Say It" },
  robots: { index: false, follow: false },
  // The address is the key to the conversation: don't leak it to other sites.
  referrer: "no-referrer",
};

export default function Page() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-ink-soft">Opening…</p>}>
      <SenderThreadView />
    </Suspense>
  );
}
