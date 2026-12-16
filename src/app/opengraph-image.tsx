import { ImageResponse } from "next/og";
import { BRAND, GAME_NAME } from "@/lib/site";

export const alt = `${GAME_NAME} – a free health game by ${BRAND}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The link preview for WhatsApp, X, Facebook and search results. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #109b8f 0%, #0b6f67 55%, #032c29 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 6, opacity: 0.85 }}>{BRAND.toUpperCase()}</div>
        <div style={{ fontSize: 120, marginTop: 20 }}>🥦 🍎 🐟 🍩</div>
        <div style={{ fontSize: 84, fontWeight: 800, marginTop: 10 }}>{GAME_NAME}</div>
        <div style={{ fontSize: 38, marginTop: 16, color: "#feb60d", fontWeight: 700 }}>
          Catch the healthy food. Dodge the junk. Beat your friends.
        </div>
      </div>
    ),
    { ...size, emoji: "twemoji" },
  );
}
