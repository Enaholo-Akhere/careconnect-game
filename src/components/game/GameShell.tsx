"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Particles } from "@/components/ui/particles";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { SparklesText } from "@/components/ui/sparkles-text";
import { ScoreCount } from "@/components/game/ScoreCount";
import { BorderBeam } from "@/components/ui/border-beam";
import { BlurFade } from "@/components/ui/blur-fade";
import { ROUND_SECONDS, tierFor, type RoundResult } from "@/lib/game/rules";
import type { Engine, Hud } from "@/lib/game/engine";
import { saveScore, signOut, type SavedScore } from "@/lib/api";
import {
  getDeviceBest,
  getPendingRound,
  getSession,
  recordDeviceBest,
  setPendingRound,
  setSignupEmail,
  type Session,
} from "@/lib/session";
import { SignupGate } from "./SignupGate";
import { SharePanel } from "./SharePanel";
import { Leaderboard } from "./Leaderboard";
import { GAME_NAME } from "@/lib/site";

type Phase = "intro" | "countdown" | "playing" | "paused" | "over";

const EMPTY_HUD: Hud = { score: 0, combo: 0, multiplier: 1, timeLeft: ROUND_SECONDS };

export function GameShell() {
  const reducedMotion = useReducedMotion() ?? false;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);

  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<Hud>(EMPTY_HUD);
  const [round, setRound] = useState<RoundResult | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [deviceBest, setDeviceBest] = useState(0);
  const [session, setSessionState] = useState<Session | null>(null);
  const [saved, setSaved] = useState<SavedScore | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [lbKey, setLbKey] = useState(0);

  const save = useCallback(async (r: RoundResult) => {
    setSaving(true);
    setSaveError(null);
    try {
      const result = await saveScore(r);
      setSaved(result);
      setPendingRound(null);
      setSignupEmail(null);
      setLbKey((k) => k + 1);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Couldn't save your score.");
      // An ended session means signing in again.
      if (!getSession()) {
        setSessionState(null);
        setPendingRound(r);
        setGateOpen(true);
      }
    } finally {
      setSaving(false);
    }
  }, []);

  // Browser-only state: the signed-in player, this device's best, and a round
  // still waiting to be saved (e.g. back from the email verification link).
  useEffect(() => {
    const s = getSession();
    const pending = getPendingRound();
    /* eslint-disable react-hooks/set-state-in-effect -- reading localStorage once after hydration */
    setSessionState(s);
    setDeviceBest(getDeviceBest());
    if (pending) {
      setRound(pending);
      setPhase("over");
      if (s) void save(pending);
      else setGateOpen(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [save]);

  // Full-screen while playing: no page scroll, no pull-to-refresh.
  const playing = phase === "countdown" || phase === "playing" || phase === "paused";
  useEffect(() => {
    if (!playing) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [playing]);

  const onEnd = useCallback(
    (r: RoundResult) => {
      setRound(r);
      setSaved(null);
      setSaveError(null);
      setNewBest(recordDeviceBest(r.score));
      setDeviceBest(getDeviceBest());
      setPhase("over");
      // On phones the page behind the full-screen game can drift while playing,
      // leaving the results off screen. Bring them back into view.
      requestAnimationFrame(() => {
        sectionRef.current?.scrollIntoView({ block: "start" });
        resultsRef.current?.focus({ preventScroll: true });
      });
      const s = getSession();
      if (s) {
        setGateOpen(false);
        void save(r);
      }
    },
    [save],
  );

  const start = useCallback(async () => {
    setRound(null);
    setSaved(null);
    setGateOpen(false);
    setHud(EMPTY_HUD);
    setCount(3);
    setPhase("countdown");
    // The engine's code loads only when someone actually plays.
    const { createEngine } = await import("@/lib/game/engine");
    if (!engineRef.current && canvasRef.current) {
      engineRef.current = createEngine(canvasRef.current, { onHud: setHud, onEnd }, {
        reducedMotion,
        fontFamily: getComputedStyle(document.body).fontFamily,
      });
    }
  }, [onEnd, reducedMotion]);

  // 3, 2, 1, go.
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      engineRef.current?.start();
      setPhase("playing"); // eslint-disable-line react-hooks/set-state-in-effect -- countdown finished
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 700);
    return () => clearTimeout(t);
  }, [phase, count]);

  const pause = useCallback(() => {
    engineRef.current?.pause();
    setPhase((p) => (p === "playing" ? "paused" : p));
  }, []);
  const resume = () => {
    engineRef.current?.resume();
    setPhase("playing");
  };

  // Switching apps (e.g. a WhatsApp notification) pauses the round.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && pause();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", pause);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", pause);
    };
  }, [pause]);

  useEffect(() => () => engineRef.current?.destroy(), []);

  // Confetti for a personal best or a top-two title.
  useEffect(() => {
    if (phase !== "over" || !round || reducedMotion) return;
    if (!(newBest || round.score >= 800)) return;
    let cancel = false;
    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancel) return;
      const colors = ["#109b8f", "#feb60d", "#7f52f5", "#ffffff"];
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.35 }, colors, disableForReducedMotion: true });
      setTimeout(() => confetti({ particleCount: 60, spread: 110, origin: { y: 0.3 }, colors }), 350);
    });
    return () => {
      cancel = true;
    };
  }, [phase, round, newBest, reducedMotion]);

  const onSignedIn = (s: Session) => {
    setSessionState(s);
    setGateOpen(false);
    if (round) void save(round);
  };

  const openGate = () => {
    if (round) setPendingRound(round);
    setGateOpen(true);
  };

  const tier = round ? tierFor(round.score) : null;
  const timeFrac = hud.timeLeft / ROUND_SECONDS;

  return (
    <section
      ref={sectionRef}
      aria-label={GAME_NAME}
      className={
        playing
          ? "fixed inset-0 z-50 flex flex-col bg-primary-50"
          : "relative flex min-h-[100svh] flex-col overflow-hidden bg-gradient-to-b from-primary-50 via-white to-primary-50"
      }
    >
      {!playing && (
        <Particles className="absolute inset-0" quantity={reducedMotion ? 0 : 60} color="#109b8f" ease={70} refresh={false} />
      )}

      {/* Play area: always mounted so the engine keeps its canvas between rounds. */}
      <div className={playing ? "relative flex flex-1 flex-col" : "hidden"}>
        <div className="relative z-10 flex items-center gap-3 px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2">
          <div className="min-w-24">
            <p className="text-[11px] font-bold tracking-widest text-primary-800/70 uppercase">Score</p>
            <p className="text-3xl leading-none font-black text-primary-800 tabular-nums" aria-live="off">
              {hud.score.toLocaleString("en-US")}
            </p>
          </div>
          <div className="flex flex-1 justify-center">
            <AnimatePresence>
              {hud.multiplier > 1 && (
                <motion.span
                  key={hud.multiplier}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  className="rounded-full bg-secondary-600 px-3 py-1 text-sm font-black text-white shadow-lg shadow-secondary-600/30"
                >
                  ×{hud.multiplier} combo
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`relative grid size-12 place-items-center rounded-full text-lg font-black tabular-nums ${hud.timeLeft <= 10 ? "text-red-600" : "text-primary-800"}`}
              style={{
                background: `conic-gradient(${hud.timeLeft <= 10 ? "#ef4444" : "#109b8f"} ${timeFrac * 360}deg, #d6f2ee 0)`,
              }}
              role="timer"
              aria-label={`${hud.timeLeft} seconds left`}
            >
              <span className="absolute inset-1 grid place-items-center rounded-full bg-white">{hud.timeLeft}</span>
            </div>
            <button
              type="button"
              onClick={pause}
              className="grid size-11 place-items-center rounded-full bg-white text-lg text-primary-800 shadow ring-1 ring-primary-100"
              aria-label="Pause"
            >
              ❚❚
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="block w-full flex-1 touch-none select-none"
          aria-label="Game area. Drag, move the mouse, or use the arrow keys to move the plate."
        />

        <AnimatePresence>
          {phase === "countdown" && (
            <motion.div
              key="count"
              className="pointer-events-none absolute inset-0 grid place-items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.span
                key={count}
                initial={{ scale: 2.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-8xl font-black text-primary-700 drop-shadow-lg"
              >
                {count === 0 ? "Go!" : count}
              </motion.span>
            </motion.div>
          )}
          {phase === "paused" && (
            <motion.div
              key="paused"
              className="absolute inset-0 grid place-items-center bg-primary-950/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="space-y-4 rounded-3xl bg-white p-8 text-center shadow-2xl">
                <p className="text-2xl font-black text-ink">Paused</p>
                <button
                  type="button"
                  onClick={resume}
                  autoFocus
                  className="rounded-full bg-primary-600 px-8 py-3 font-extrabold text-white"
                >
                  Resume
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {phase === "intro" && <Intro onPlay={start} best={deviceBest} />}

      {phase === "over" && round && tier && (
        <div
          ref={resultsRef}
          tabIndex={-1}
          aria-label="Your results"
          className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 py-8 outline-none"
        >
          <BlurFade delay={0.05} inView={false} blur="0px">
            <div className="relative overflow-hidden rounded-[2rem] bg-white p-6 text-center shadow-xl ring-1 ring-primary-100">
              <p className="text-7xl" aria-hidden>
                {tier.emoji}
              </p>
              <SparklesText
                className="mt-2 text-3xl font-black text-primary-800"
                colors={{ first: "#feb60d", second: "#109b8f" }}
                sparklesCount={reducedMotion ? 0 : 8}
              >
                {tier.title}
              </SparklesText>
              <p className="mt-1 text-ink-soft">{tier.line}</p>
              <p className="mt-4 text-xs font-bold tracking-widest text-ink-soft uppercase">Your score</p>
              <ScoreCount value={round.score} animate={!reducedMotion} className="text-6xl font-black tracking-tight text-primary-700" />
              {newBest && <p className="mt-1 text-sm font-extrabold text-secondary-600">New personal best! 🎉</p>}
              <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                <Stat label="Healthy" value={round.caught} />
                <Stat label="Best combo" value={round.bestCombo} />
                <Stat label="Junk" value={round.junk} />
              </dl>
              <BorderBeam size={90} duration={7} colorFrom="#109b8f" colorTo="#feb60d" borderWidth={2} />
            </div>
          </BlurFade>

          <BlurFade delay={0.2} inView={false} blur="0px">
            <div className="rounded-[2rem] bg-white/90 p-6 shadow-lg ring-1 ring-primary-100">
              {saved ? (
                <div className="space-y-4">
                  <p className="text-center text-sm text-ink-soft">
                    Saved to your account
                    {saved.rank ? (
                      <>
                        {" · "}
                        <strong className="text-ink">#{saved.rank}</strong> all time
                      </>
                    ) : null}
                    {" · best "}
                    <strong className="text-ink">{saved.best.toLocaleString("en-US")}</strong>
                  </p>
                  <SharePanel round={round} name={session?.player.name} />
                </div>
              ) : session && (saving || !saveError) ? (
                <p className="py-6 text-center text-ink-soft" role="status">
                  Saving your score…
                </p>
              ) : gateOpen ? (
                <div className="space-y-3">
                  <h2 className="text-center text-xl font-black text-ink">Save &amp; share your score</h2>
                  <SignupGate
                    onSignedIn={onSignedIn}
                    intro="Create a free CareConnect account to save this score and get your share card."
                  />
                </div>
              ) : (
                <div className="space-y-3 text-center">
                  {saveError && (
                    <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                      {saveError}
                    </p>
                  )}
                  <ShimmerButton
                    onClick={session ? () => save(round) : openGate}
                    background="linear-gradient(135deg,#109b8f,#0b6f67)"
                    className="w-full py-4 text-base font-extrabold"
                  >
                    {session ? "Try saving again" : "Save & share my score 🏅"}
                  </ShimmerButton>
                  <p className="text-xs text-ink-soft">Free account · Google or email · takes 30 seconds</p>
                </div>
              )}
            </div>
          </BlurFade>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={start}
              className="flex-1 rounded-full bg-primary-600 px-6 py-3.5 font-extrabold text-white shadow-lg shadow-primary-600/25 transition hover:bg-primary-700"
            >
              Play again ↻
            </button>
            {session && (
              <button
                type="button"
                onClick={() => {
                  signOut();
                  setSessionState(null);
                  setSaved(null);
                }}
                className="rounded-full px-4 py-3.5 text-sm font-bold text-ink-soft ring-1 ring-primary-200"
              >
                Sign out
              </button>
            )}
          </div>

          <Leaderboard refreshKey={lbKey} highlight={session?.player.name.split(" ")[0]} />
        </div>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-primary-50 px-2 py-3">
      <dd className="text-2xl font-black text-primary-800 tabular-nums">{value}</dd>
      <dt className="text-[11px] font-bold tracking-wide text-ink-soft uppercase">{label}</dt>
    </div>
  );
}

function Intro({ onPlay, best }: { onPlay: () => void; best: number }) {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <p className="rounded-full bg-white/80 px-4 py-1.5 text-xs font-extrabold tracking-widest text-primary-700 uppercase shadow-sm ring-1 ring-primary-100">
        CareConnect · Free health game
      </p>
      <div className="text-6xl" aria-hidden>
        🥦🍎🐟
      </div>
      <h1>
        <SparklesText className="text-4xl leading-tight font-black text-primary-800 sm:text-5xl" colors={{ first: "#feb60d", second: "#109b8f" }}>
          {GAME_NAME}
        </SparklesText>
      </h1>
      <p className="text-lg text-ink-soft">
        Catch the healthy food, dodge the junk, and build combos. You have <strong className="text-ink">45 seconds</strong>.
      </p>
      <ul className="grid w-full grid-cols-3 gap-2 text-sm">
        <li className="rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-primary-100">
          <span className="block text-2xl" aria-hidden>
            🥗
          </span>
          Catch good food
        </li>
        <li className="rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-primary-100">
          <span className="block text-2xl" aria-hidden>
            🍩
          </span>
          Dodge junk
        </li>
        <li className="rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-primary-100">
          <span className="block text-2xl" aria-hidden>
            🔥
          </span>
          Chain combos
        </li>
      </ul>
      <ShimmerButton
        onClick={onPlay}
        background="linear-gradient(135deg,#109b8f,#0b6f67)"
        className="w-full max-w-xs py-4 text-lg font-black"
        aria-label="Play Healthy Plate Catcher"
      >
        Play now ▶
      </ShimmerButton>
      <p className="text-sm text-ink-soft">
        {best > 0 ? (
          <>
            Your best on this device: <strong className="text-ink">{best.toLocaleString("en-US")}</strong>
          </>
        ) : (
          "Drag your finger, move the mouse, or use the arrow keys."
        )}
      </p>
      <a href="#how-to-play" className="text-sm font-bold text-primary-700 underline underline-offset-4">
        How to play &amp; scoring ↓
      </a>
    </div>
  );
}
