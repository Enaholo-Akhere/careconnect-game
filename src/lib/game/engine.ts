import {
  BASE_POINTS,
  HEALTHY,
  JUNK,
  JUNK_PENALTY,
  ROUND_SECONDS,
  multiplierFor,
  type RoundResult,
} from "./rules";

/**
 * The game loop, in plain canvas: nothing in React re-renders per frame.
 * React only hears about it through `onHud` (when a shown number changes)
 * and `onEnd`.
 */

export type Hud = { score: number; combo: number; multiplier: number; timeLeft: number };

type Events = {
  onHud: (hud: Hud) => void;
  onEnd: (result: RoundResult) => void;
};

type Item = { x: number; y: number; vy: number; rot: number; vr: number; emoji: string; good: boolean };
type Float = { x: number; y: number; text: string; color: string; life: number; size: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function createEngine(
  canvas: HTMLCanvasElement,
  events: Events,
  {
    reducedMotion = false,
    /** Canvas can't read CSS variables, so the caller passes the real font family. */
    fontFamily = "system-ui, sans-serif",
  } = {},
) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  // Phones are mostly 3x screens; drawing at less makes the food look soft.
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  // Sprites are drawn rotated, so give them extra pixels to sample from.
  const SPRITE_SCALE = dpr * 1.5;

  // Layout, recomputed on resize.
  let W = 0;
  let H = 0;
  let itemSize = 48;
  let plateW = 110;
  let plateY = 0;
  let speedScale = 1;
  let sky: CanvasGradient | null = null;
  const sprites = new Map<string, HTMLCanvasElement>();

  // Round state.
  let items: Item[] = [];
  let floats: Float[] = [];
  let sparks: Spark[] = [];
  let plateX = 0;
  let targetX = 0;
  let squash = 0;
  let shake = 0;
  let elapsed = 0;
  let spawnIn = 0.4;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let caught = 0;
  let junk = 0;
  let missed = 0;
  let lastHud = "";

  let raf = 0;
  let lastTs: number | null = null;
  let running = false;
  let ended = false;
  const keys = { left: false, right: false };

  /** Each emoji drawn once into its own small canvas; frames then just copy pixels. */
  const sprite = (emoji: string, good: boolean) => {
    const key = `${emoji}|${itemSize}`;
    let c = sprites.get(key);
    if (c) return c;
    const px = Math.ceil(itemSize * SPRITE_SCALE);
    c = document.createElement("canvas");
    c.width = c.height = px;
    const g = c.getContext("2d")!;
    g.scale(px / itemSize, px / itemSize);
    // A crisp tinted disc with a clean ring says "good" or "bad" even to someone
    // who doesn't know the food. (A soft glow here read as a blurry fruit on phones.)
    const r = itemSize / 2;
    g.beginPath();
    g.arc(r, r, r - 1.5, 0, Math.PI * 2);
    g.fillStyle = good ? "rgba(16,155,143,0.14)" : "rgba(239,68,68,0.14)";
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = good ? "rgba(16,155,143,0.55)" : "rgba(239,68,68,0.6)";
    g.stroke();
    // Colour emoji take their opacity from fillStyle: draw them fully opaque,
    // or they come out faded (with a gradient here, faded towards the edges).
    g.fillStyle = "#000";
    g.font = `${Math.round(itemSize * 0.78)}px ${EMOJI_FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(emoji, itemSize / 2, itemSize / 2 + itemSize * 0.04);
    sprites.set(key, c);
    return c;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Resizing resets the context, so ask for the best image filtering again.
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const nextSize = Math.round(clamp(W * 0.15, 48, 72));
    if (nextSize !== itemSize) sprites.clear();
    itemSize = nextSize;
    plateW = clamp(W * 0.27, 90, 160);
    plateY = H - clamp(H * 0.09, 44, 76);
    speedScale = clamp(H / 720, 0.75, 1.4);
    plateX = clamp(plateX || W / 2, plateW / 2, W - plateW / 2);
    targetX = clamp(targetX || W / 2, plateW / 2, W - plateW / 2);
    sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#effaf8");
    sky.addColorStop(0.65, "#d6f2ee");
    sky.addColorStop(1, "#aee4dd");
    if (!running) draw();
  };

  const emitHud = () => {
    const hud: Hud = {
      score,
      combo,
      multiplier: multiplierFor(combo),
      timeLeft: Math.max(0, Math.ceil(ROUND_SECONDS - elapsed)),
    };
    const key = `${hud.score}|${hud.combo}|${hud.timeLeft}`;
    if (key !== lastHud) {
      lastHud = key;
      events.onHud(hud);
    }
  };

  const float = (x: number, y: number, text: string, color: string, size = 22) =>
    floats.push({ x, y, text, color, life: 1, size });

  const burst = (x: number, y: number, color: string, n = 10) => {
    if (reducedMotion) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 160;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 1, color });
    }
  };

  const spawn = () => {
    const p = elapsed / ROUND_SECONDS;
    const good = Math.random() > lerp(0.28, 0.42, p);
    const margin = itemSize / 2 + 4;
    // Not straight on top of the last item, so two never overlap at the top.
    let x = lerp(margin, W - margin, Math.random());
    const last = items[items.length - 1];
    if (last && last.y < itemSize * 1.5 && Math.abs(last.x - x) < itemSize) {
      x = clamp(x + (x < W / 2 ? 1 : -1) * itemSize * 1.6, margin, W - margin);
    }
    items.push({
      x,
      y: -itemSize / 2,
      vy: lerp(190, 390, p) * speedScale * (0.85 + Math.random() * 0.3),
      rot: (Math.random() - 0.5) * 0.6,
      vr: (Math.random() - 0.5) * 2,
      emoji: good ? pick(HEALTHY) : pick(JUNK),
      good,
    });
  };

  const catchItem = (it: Item) => {
    squash = 1;
    if (it.good) {
      combo += 1;
      caught += 1;
      bestCombo = Math.max(bestCombo, combo);
      const mult = multiplierFor(combo);
      const pts = BASE_POINTS * mult;
      score += pts;
      float(it.x, plateY - 30, `+${pts}`, "#0b6f67");
      // Announce each new multiplier as it's reached.
      if (mult > 1 && multiplierFor(combo - 1) < mult) float(W / 2, H * 0.32, `×${mult} COMBO!`, "#7f52f5", 34);
      burst(it.x, plateY - 10, "#109b8f");
    } else {
      junk += 1;
      combo = 0;
      score = Math.max(0, score - JUNK_PENALTY);
      float(it.x, plateY - 30, `-${JUNK_PENALTY}`, "#dc2626");
      burst(it.x, plateY - 10, "#ef4444", 6);
      if (!reducedMotion) shake = 0.3;
      navigator.vibrate?.(40);
    }
  };

  const update = (dt: number) => {
    elapsed += dt;

    // Keyboard steering.
    const kb = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (kb) targetX += kb * W * 1.3 * dt;
    targetX = clamp(targetX, plateW / 2, W - plateW / 2);
    plateX += (targetX - plateX) * Math.min(1, dt * 20);

    spawnIn -= dt;
    if (spawnIn <= 0 && elapsed < ROUND_SECONDS - 0.6) {
      spawn();
      spawnIn = lerp(0.78, 0.4, elapsed / ROUND_SECONDS) * (0.8 + Math.random() * 0.4);
    }

    const plateTop = plateY - 10;
    const reach = plateW / 2 + itemSize * 0.2;
    items = items.filter((it) => {
      it.y += it.vy * dt;
      it.rot += it.vr * dt;
      const bottom = it.y + itemSize * 0.35;
      if (bottom >= plateTop && it.y <= plateY + 6 && Math.abs(it.x - plateX) <= reach) {
        catchItem(it);
        return false;
      }
      if (it.y - itemSize / 2 > H) {
        if (it.good) {
          missed += 1;
          if (combo >= 3) float(it.x, H - 20, "combo lost", "#4e545f", 16);
          combo = 0;
        }
        return false;
      }
      return true;
    });

    floats = floats.filter((f) => {
      f.life -= dt * 1.3;
      f.y -= 50 * dt;
      return f.life > 0;
    });
    sparks = sparks.filter((s) => {
      s.life -= dt * 2.2;
      s.vy += 400 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      return s.life > 0;
    });
    squash = Math.max(0, squash - dt * 6);
    shake = Math.max(0, shake - dt);

    emitHud();
    if (elapsed >= ROUND_SECONDS) finish();
  };

  const drawPlate = () => {
    const sx = 1 + squash * 0.08;
    const sy = 1 - squash * 0.12;
    const w = (plateW / 2) * sx;
    const h = plateW * 0.17 * sy;
    ctx.save();
    ctx.translate(plateX, plateY);
    // Shadow
    ctx.fillStyle = "rgba(3,44,41,0.18)";
    ctx.beginPath();
    ctx.ellipse(0, h * 1.5, w * 0.9, h * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rim
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0c8075";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Well
    ctx.fillStyle = "#e6f6f3";
    ctx.beginPath();
    ctx.ellipse(0, -1, w * 0.66, h * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const draw = () => {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);

    ctx.fillStyle = sky ?? "#effaf8";
    ctx.fillRect(-10, -10, W + 20, H + 20);

    // Last 10 seconds: a gentle warm tint as a hurry-up cue.
    const left = ROUND_SECONDS - elapsed;
    if (running && left < 10) {
      ctx.fillStyle = `rgba(254,182,13,${0.08 + 0.06 * Math.sin(elapsed * 8)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Table line
    ctx.fillStyle = "rgba(12,128,117,0.12)";
    ctx.fillRect(0, plateY + plateW * 0.2, W, H);

    for (const it of items) {
      const img = sprite(it.emoji, it.good);
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot);
      ctx.drawImage(img, -itemSize / 2, -itemSize / 2, itemSize, itemSize);
      ctx.restore();
    }

    drawPlate();

    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of floats) {
      ctx.globalAlpha = Math.min(1, f.life * 1.5);
      ctx.font = `800 ${f.size}px ${fontFamily}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  const frame = (ts: number) => {
    if (!running) return;
    // Clamp the step so a stalled tab doesn't teleport everything.
    const dt = lastTs === null ? 0 : Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    if (!running) return;
    draw();
    raf = requestAnimationFrame(frame);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    running = false;
    cancelAnimationFrame(raf);
    draw();
    events.onEnd({ score, caught, junk, missed, bestCombo });
  };

  // Input -------------------------------------------------------------------
  const pointerTo = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    targetX = e.clientX - rect.left;
  };
  const onPointerDown = (e: PointerEvent) => {
    canvas.setPointerCapture?.(e.pointerId);
    pointerTo(e);
  };
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    // Steer only during a round, and never take keys from a form field
    // (the sign-up form needs its "a" and "d").
    const t = e.target as HTMLElement | null;
    if (!running || t?.closest?.("input, textarea, select, [contenteditable]")) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = down;
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = down;
    else return;
    e.preventDefault();
  };
  const onKeyDown = onKey(true);
  const onKeyUp = onKey(false);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", pointerTo);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  resize();

  return {
    start() {
      items = [];
      floats = [];
      sparks = [];
      elapsed = 0;
      spawnIn = 0.4;
      score = combo = bestCombo = caught = junk = missed = 0;
      lastHud = "";
      ended = false;
      plateX = targetX = W / 2;
      running = true;
      lastTs = null;
      emitHud();
      raf = requestAnimationFrame(frame);
    },
    pause() {
      if (!running) return;
      running = false;
      keys.left = keys.right = false;
      cancelAnimationFrame(raf);
    },
    resume() {
      if (running || ended) return;
      running = true;
      lastTs = null;
      raf = requestAnimationFrame(frame);
    },
    get isRunning() {
      return running;
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", pointerTo);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
