import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/site";

export const alt = `${BRAND} – Say It: kind anonymous messages`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Link preview for Say It pages, including every friend's send link. */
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
          background: "linear-gradient(135deg, #7f52f5 0%, #3f61c9 50%, #0b6f67 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 6, opacity: 0.85 }}>{`${BRAND.toUpperCase()} · SAY IT`}</div>
        <div style={{ fontSize: 140, marginTop: 10 }}>💌</div>
        <div style={{ fontSize: 76, fontWeight: 800, marginTop: 6 }}>Send me a kind message</div>
        <div style={{ fontSize: 38, marginTop: 16, color: "#feb60d", fontWeight: 700 }}>Anonymous · Kind words only · Free</div>
      </div>
    ),
    { ...size, emoji: "twemoji" },
  );
}
