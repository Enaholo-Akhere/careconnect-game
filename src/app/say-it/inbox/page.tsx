import type { Metadata } from "next";
import { InboxApp } from "@/components/sayit/Inbox";

export const metadata: Metadata = {
  title: { absolute: "My Say It inbox | CareConnect" },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <InboxApp />;
}
