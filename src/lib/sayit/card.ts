import { CARD_H, CARD_W, downloadCard } from "@/lib/shareCard";
import { MAIN_SITE_URL, SITE_HOST, SITE_URL } from "@/lib/site";

/**
 * A Say It card: one kind message (and, if they like, their reply) as a
 * 1080×1920 PNG for WhatsApp Status, ending with a health tip from CareConnect.
 */
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';
const MAIN_HOST = MAIN_SITE_URL.replace(/^https?:\/\//, "");

export const sayItLink = (handle: string) => `${SITE_URL}/say-it/${handle}`;

type CardInput = { message: string; reply?: string; prompt?: string; handle: string; tip: string; fontFamily: string };

/** Splits text into lines that fit `width`, breaking very long words too. */
const wrap = (g: CanvasRenderingContext2D, text: string, width: number) => {
  const lines: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      if (g.measureText(word).width <= width) {
        line = word;
        continue;
      }
      // A word wider than the line: break it by characters.
      line = "";
      for (const ch of Array.from(word)) {
        if (g.measureText(line + ch).width > width) {
          lines.push(line);
          line = ch;
        } else line += ch;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
};

/** The largest font size (from `max` down to `min`) at which the text fits the box. */
const fit = (g: CanvasRenderingContext2D, text: string, font: (s: number) => string, width: number, height: number, max: number, min: number) => {
  for (let size = max; size >= min; size -= 2) {
    g.font = font(size);
    const lines = wrap(g, text, width);
    if (lines.length * size * 1.3 <= height) return { size, lines };
  }
  g.font = font(min);
  const lines = wrap(g, text, width);
  const maxLines = Math.max(1, Math.floor(height / (min * 1.3)));
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s*\S*$/, "")}…`;
  }
  return { size: min, lines };
};

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};

export async function drawSayItCard(canvas: HTMLCanvasElement, input: CardInput) {
  await document.fonts?.ready;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext("2d")!;
  const font = (weight: number) => (size: number) => `${weight} ${size}px ${input.fontFamily}, ${EMOJI_FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";

  // Background: CareConnect purple into teal, with a warm glow behind the message.
  const bg = g.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, "#7f52f5");
  bg.addColorStop(0.5, "#3f61c9");
  bg.addColorStop(1, "#0b6f67");
  g.fillStyle = bg;
  g.fillRect(0, 0, CARD_W, CARD_H);
  const glow = g.createRadialGradient(540, 760, 60, 540, 760, 700);
  glow.addColorStop(0, "rgba(254,182,13,0.28)");
  glow.addColorStop(1, "rgba(254,182,13,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, CARD_W, CARD_H);

  // Soft hearts in the corners.
  for (const [x, y, s, r] of [
    [120, 250, 80, -0.3],
    [970, 330, 64, 0.3],
    [90, 1180, 56, 0.2],
    [1000, 1100, 72, -0.2],
  ] as const) {
    g.save();
    g.globalAlpha = 0.35;
    g.translate(x, y);
    g.rotate(r);
    g.font = `${s}px ${EMOJI_FONT}`;
    g.fillText("💜", 0, 0);
    g.restore();
  }

  // Header
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.font = font(700)(38);
  g.fillText("CARECONNECT · SAY IT", 540, 110);
  g.font = `150px ${EMOJI_FONT}`;
  g.fillText("💌", 540, 250);
  g.fillStyle = "#ffffff";
  g.font = font(800)(56);
  g.fillText("Someone told me…", 540, 390);

  if (input.prompt) {
    g.font = font(700)(34);
    const label = input.prompt.length > 48 ? `${input.prompt.slice(0, 47)}…` : input.prompt;
    const w = Math.min(960, g.measureText(label).width + 80);
    roundRect(g, 540 - w / 2, 440, w, 72, 36);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fill();
    g.fillStyle = "#ffffff";
    g.fillText(label, 540, 477);
  }

  // The message, in a white card that sizes its text to fit.
  const hasReply = Boolean(input.reply?.trim());
  const boxTop = 550;
  const boxH = hasReply ? 560 : 720;
  roundRect(g, 70, boxTop, 940, boxH, 56);
  g.fillStyle = "#ffffff";
  g.shadowColor = "rgba(3,44,41,0.25)";
  g.shadowBlur = 40;
  g.shadowOffsetY = 12;
  g.fill();
  g.shadowColor = "transparent";
  const msg = fit(g, `“${input.message.trim()}”`, font(800), 820, boxH - 120, 72, 34);
  g.fillStyle = "#1d1640";
  const lineH = msg.size * 1.3;
  let y = boxTop + boxH / 2 - ((msg.lines.length - 1) * lineH) / 2;
  for (const line of msg.lines) {
    g.fillText(line, 540, y);
    y += lineH;
  }

  // Their reply, if they chose to include it.
  let after = boxTop + boxH + 40;
  if (hasReply) {
    const replyH = 200;
    roundRect(g, 150, after, 860, replyH, 44);
    g.fillStyle = "rgba(254,182,13,0.95)";
    g.fill();
    g.fillStyle = "#3a2600";
    g.font = font(800)(28);
    g.textAlign = "left";
    g.fillText("MY REPLY", 200, after + 42);
    g.textAlign = "center";
    const rep = fit(g, input.reply!.trim(), font(700), 760, replyH - 90, 44, 26);
    g.fillStyle = "#2b1c00";
    let ry = after + 70 + ((replyH - 90) - rep.lines.length * rep.size * 1.3) / 2 + (rep.size * 1.3) / 2;
    for (const line of rep.lines) {
      g.fillText(line, 580, ry);
      ry += rep.size * 1.3;
    }
    after += replyH + 40;
  }

  // Their link, printed: nobody can tap a link inside a Status.
  g.fillStyle = "#ffffff";
  g.font = font(800)(48);
  g.fillText("Send me one, anonymously 👇", 540, after + 50);
  const host = `${SITE_HOST}/say-it/${input.handle}`;
  let size = 42;
  g.font = font(800)(size);
  while (g.measureText(host).width > 860 && size > 26) g.font = font(800)((size -= 2));
  const pillW = Math.min(980, g.measureText(host).width + 100);
  roundRect(g, 540 - pillW / 2, after + 100, pillW, 96, 48);
  g.fillStyle = "#ffffff";
  g.fill();
  g.fillStyle = "#4b2fc2";
  g.fillText(host, 540, after + 149);

  // Health tip from CareConnect at the bottom.
  const tipTop = 1610;
  roundRect(g, 60, tipTop, 960, 260, 44);
  g.fillStyle = "rgba(3,44,41,0.45)";
  g.fill();
  g.fillStyle = "#feb60d";
  g.font = font(800)(30);
  g.fillText("💡 HEALTH TIP FROM CARECONNECT", 540, tipTop + 50);
  const tip = fit(g, input.tip, font(600), 860, 110, 38, 26);
  g.fillStyle = "#ffffff";
  let ty = tipTop + 108 + (110 - tip.lines.length * tip.size * 1.3) / 2 + (tip.size * 1.3) / 2 - 20;
  for (const line of tip.lines) {
    g.fillText(line, 540, ty);
    ty += tip.size * 1.3;
  }
  g.fillStyle = "rgba(255,255,255,0.8)";
  g.font = font(700)(28);
  g.fillText(`Book a doctor: ${MAIN_HOST}`, 540, tipTop + 225);
}

/** The text that goes with the image: clickable links work here, unlike on the image. */
export const sayItShareText = (handle: string, tip: string) =>
  `Send me an anonymous kind message 💌 ${sayItLink(handle)}\n\n💡 Health tip: ${tip} More from CareConnect: ${MAIN_SITE_URL}`;

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the image"))), "image/png"),
  );

/** Opens the share sheet with the image (WhatsApp → My Status); else downloads it. */
export async function shareSayItCard(canvas: HTMLCanvasElement, handle: string, tip: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await toBlob(canvas);
  const file = new File([blob], `say-it-${handle}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: sayItShareText(handle, tip) });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancelled";
    }
  }
  downloadCard(blob, file.name);
  return "downloaded";
}

export const downloadSayItCard = async (canvas: HTMLCanvasElement, handle: string) =>
  downloadCard(await toBlob(canvas), `say-it-${handle}.png`);

/** Text-only WhatsApp share of their link (no image). */
export const whatsappLinkFor = (handle: string, text?: string) =>
  `https://wa.me/?text=${encodeURIComponent(text ?? `Send me an anonymous kind message 💌 ${sayItLink(handle)}`)}`;
