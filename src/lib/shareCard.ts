import { tierFor, type RoundResult } from "./game/rules";
import { BRAND, GAME_NAME, SITE_HOST, SITE_URL } from "./site";

/**
 * The share card: a 1080×1920 PNG, the size of a WhatsApp Status. The address is
 * printed on it because nobody can tap a link inside a Status.
 */
export const CARD_W = 1080;
export const CARD_H = 1920;

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

// Fixed positions, so every card looks the same: [x, y, size, emoji, rotation].
const DECOR: [number, number, number, string, number][] = [
  [110, 300, 90, "🥦", -0.3],
  [960, 260, 80, "🍎", 0.25],
  [80, 1180, 70, "🐟", 0.2],
  [990, 1120, 84, "💧", -0.15],
  [160, 1560, 76, "🥕", 0.4],
  [930, 1600, 70, "🥑", -0.3],
  [880, 1440, 60, "🍌", 0.1],
];

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};

export async function drawShareCard(
  canvas: HTMLCanvasElement,
  round: RoundResult,
  { name, fontFamily }: { name?: string; fontFamily: string },
) {
  // Text drawn before the web font loads would fall back to a system font.
  await document.fonts?.ready;

  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext("2d")!;
  const tier = tierFor(round.score);
  const font = (weight: number, size: number) => `${weight} ${size}px ${fontFamily}`;

  // Background
  const bg = g.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, "#109b8f");
  bg.addColorStop(0.55, "#0b6f67");
  bg.addColorStop(1, "#032c29");
  g.fillStyle = bg;
  g.fillRect(0, 0, CARD_W, CARD_H);

  const glow = g.createRadialGradient(540, 820, 40, 540, 820, 620);
  glow.addColorStop(0, "rgba(254,182,13,0.35)");
  glow.addColorStop(1, "rgba(254,182,13,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, CARD_W, CARD_H);

  g.textAlign = "center";
  g.textBaseline = "middle";

  for (const [x, y, size, emoji, rot] of DECOR) {
    g.save();
    g.globalAlpha = 0.5;
    g.translate(x, y);
    g.rotate(rot);
    g.font = `${size}px ${EMOJI_FONT}`;
    g.fillText(emoji, 0, 0);
    g.restore();
  }

  // Header
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.font = font(700, 40);
  g.fillText(BRAND.toUpperCase(), 540, 110);
  g.fillStyle = "#ffffff";
  g.font = font(800, 64);
  g.fillText(GAME_NAME, 540, 260);

  // Title badge
  g.font = `260px ${EMOJI_FONT}`;
  g.fillText(tier.emoji, 540, 560);

  g.fillStyle = "#feb60d";
  g.font = font(800, 92);
  g.fillText(tier.title, 540, 760);

  const player = name?.trim();
  if (player) {
    // The player's name, shrunk to fit if it's long.
    let size = 66;
    g.font = font(800, size);
    while (g.measureText(player).width > 900 && size > 36) g.font = font(800, (size -= 4));
    g.fillStyle = "#ffffff";
    g.fillText(player, 540, 868);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = font(600, 40);
    g.fillText("scored", 540, 936);
  } else {
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.font = font(600, 44);
    g.fillText("I scored", 540, 900);
  }

  g.fillStyle = "#ffffff";
  g.font = font(800, 220);
  g.fillText(round.score.toLocaleString("en-US"), 540, 1075);

  // Stats
  const stats: [string, string][] = [
    [String(round.caught), "healthy caught"],
    [String(round.bestCombo), "best combo"],
    [String(round.junk), "junk caught"],
  ];
  const colW = 300;
  roundRect(g, 540 - (colW * 3) / 2 - 10, 1220, colW * 3 + 20, 190, 40);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fill();
  stats.forEach(([value, label], i) => {
    const x = 540 + (i - 1) * colW;
    g.fillStyle = "#ffffff";
    g.font = font(800, 72);
    g.fillText(value, x, 1290);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.font = font(600, 32);
    g.fillText(label, x, 1360);
  });

  g.fillStyle = "#ffffff";
  g.font = font(800, 68);
  g.fillText("Can you beat me? 🥗", 540, 1530);

  // Address pill
  g.font = font(800, 46);
  const pillW = Math.min(980, g.measureText(SITE_HOST).width + 120);
  roundRect(g, 540 - pillW / 2, 1660, pillW, 110, 55);
  g.fillStyle = "#ffffff";
  g.fill();
  g.fillStyle = "#0b6f67";
  g.fillText(SITE_HOST, 540, 1716);

  g.fillStyle = "rgba(255,255,255,0.75)";
  g.font = font(600, 30);
  g.fillText("Free · 45 seconds · Play in your browser", 540, 1840);
}

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the image"))), "image/png"),
  );

export const shareText = (score: number) => {
  const tier = tierFor(score);
  return `I scored ${score.toLocaleString("en-US")} on ${GAME_NAME} and I'm a ${tier.title} ${tier.emoji} Can you beat me? 👉 ${SITE_URL}`;
};

/**
 * Opens the phone's share sheet with the image attached (WhatsApp → My Status is
 * two taps from there). Where files can't be shared, downloads the image instead.
 */
export async function shareCard(canvas: HTMLCanvasElement, score: number): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await toBlob(canvas);
  const file = new File([blob], `healthy-plate-${score}.png`, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: shareText(score) });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancelled";
      // Some browsers refuse at the last moment: fall through to a download.
    }
  }
  downloadCard(blob, file.name);
  return "downloaded";
}

export function downloadCard(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A text-only share to WhatsApp, for desktop or when the image can't be attached. */
export const whatsappLink = (score: number) => `https://wa.me/?text=${encodeURIComponent(shareText(score))}`;
