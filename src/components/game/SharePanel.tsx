"use client";

import { useEffect, useRef, useState } from "react";
import type { RoundResult } from "@/lib/game/rules";
import { ShimmerButton } from "@/components/ui/shimmer-button";

/** The share card preview, plus share, download and WhatsApp buttons. */
export function SharePanel({ round, name }: { round: RoundResult; name?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  // The name printed on the card: their account name, editable before sharing.
  const [cardName, setCardName] = useState(name ?? "");
  const [drawnName, setDrawnName] = useState(cardName);

  // Redraw shortly after they stop typing, not on every key.
  useEffect(() => {
    const t = setTimeout(() => setDrawnName(cardName.trim()), 200);
    return () => clearTimeout(t);
  }, [cardName]);

  useEffect(() => {
    let live = true;
    (async () => {
      const { drawShareCard } = await import("@/lib/shareCard");
      if (!canvasRef.current || !live) return;
      await drawShareCard(canvasRef.current, round, { name: drawnName, fontFamily: getComputedStyle(document.body).fontFamily });
      if (!live) return;
      setReady(true);
      const probe = new File([""], "probe.png", { type: "image/png" });
      setCanShareFiles(Boolean(navigator.canShare?.({ files: [probe] })));
    })();
    return () => {
      live = false;
    };
  }, [round, drawnName]);

  const share = async () => {
    if (!canvasRef.current) return;
    const { shareCard } = await import("@/lib/shareCard");
    const result = await shareCard(canvasRef.current, round.score);
    setStatus(
      result === "shared"
        ? "Shared! Pick WhatsApp → My Status to post it."
        : result === "downloaded"
          ? "Image saved. Post it to your WhatsApp Status from your gallery."
          : null,
    );
  };

  const download = async () => {
    if (!canvasRef.current) return;
    const { downloadCard } = await import("@/lib/shareCard");
    canvasRef.current.toBlob((b) => b && downloadCard(b, `healthy-plate-${round.score}.png`), "image/png");
    setStatus("Image saved.");
  };

  const whatsapp = async () => {
    const { whatsappLink } = await import("@/lib/shareCard");
    window.open(whatsappLink(round.score), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-4">
      <div className="mx-auto w-44 overflow-hidden rounded-2xl shadow-xl ring-4 ring-white sm:w-52">
        <canvas
          ref={canvasRef}
          className={`block aspect-[9/16] h-auto w-full bg-primary-700 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
          role="img"
          aria-label={`Share card showing a score of ${round.score}`}
        />
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-bold tracking-wider text-ink-soft uppercase">Name on your card</span>
        <input
          value={cardName}
          onChange={(e) => setCardName(e.target.value.slice(0, 28))}
          maxLength={28}
          autoComplete="name"
          placeholder="Your name"
          className="w-full rounded-2xl border border-primary-200 bg-white px-4 py-3 text-base text-ink outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
        />
      </label>

      <ShimmerButton
        onClick={share}
        disabled={!ready}
        background="linear-gradient(135deg,#109b8f,#0b6f67)"
        className="w-full py-4 text-base font-extrabold"
      >
        {canShareFiles ? "Share to WhatsApp Status 📲" : "Save image for your Status 📲"}
      </ShimmerButton>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={whatsapp}
          className="rounded-full bg-[#25D366] px-4 py-3 text-sm font-extrabold text-white transition hover:brightness-95"
        >
          Send on WhatsApp
        </button>
        <button
          type="button"
          onClick={download}
          disabled={!ready}
          className="rounded-full bg-white px-4 py-3 text-sm font-extrabold text-primary-700 ring-1 ring-primary-200 transition hover:bg-primary-50"
        >
          Download image
        </button>
      </div>
      {status && (
        <p className="text-center text-sm text-ink-soft" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
