import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { BRAND, GAME_DESCRIPTION, GAME_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Self-hosted at build time: no request to Google and no render-blocking stylesheet.
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-game" });

const title = `${GAME_NAME} – Free Health Game by ${BRAND}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${GAME_NAME}` },
  description: GAME_DESCRIPTION,
  applicationName: GAME_NAME,
  keywords: [
    "health game",
    "healthy eating game",
    "nutrition game",
    "free online game",
    "WhatsApp game",
    "healthy food quiz",
    "CareConnect",
  ],
  authors: [{ name: BRAND }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: `${GAME_NAME} by ${BRAND}`,
    locale: "en_NG",
    url: "/",
    title,
    description: GAME_DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title, description: GAME_DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  icons: {
    icon: [{ url: "/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: "/apple-touch-icon.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c8075",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={manrope.variable}>
      {/* Browser extensions (e.g. Grammarly's data-gr-ext-installed) add attributes to
          <body> before React loads. This ignores attribute differences on <body> only,
          not its children. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
