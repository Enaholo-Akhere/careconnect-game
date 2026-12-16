/**
 * Healthy Plate Catcher's rules. The backend checks saved scores against the
 * same limits (Backend/src/games/games.validation.ts): keep them in step.
 */
export const ROUND_SECONDS = 45;

/** Points for a healthy catch before the combo multiplier. */
export const BASE_POINTS = 10;
/** The combo multiplier grows by 1 every this many healthy catches in a row… */
export const COMBO_STEP = 5;
/** …up to this. A catch is never worth more than BASE_POINTS × MAX_MULTIPLIER. */
export const MAX_MULTIPLIER = 5;
/** Catching junk costs this many points and breaks the combo. */
export const JUNK_PENALTY = 15;

export const multiplierFor = (combo: number) =>
  Math.min(MAX_MULTIPLIER, 1 + Math.floor(Math.max(0, combo - 1) / COMBO_STEP));

export const HEALTHY = ["🥦", "🍎", "🐟", "💧", "🥕", "🍌", "🥑", "🍉", "🥬", "🥚"] as const;
export const JUNK = ["🍩", "🍟", "🥤", "🍔", "🍬", "🍰", "🌭"] as const;

export type Tier = {
  min: number;
  title: string;
  emoji: string;
  line: string;
};

/** Players share titles more than numbers. Highest first. */
export const TIERS: Tier[] = [
  { min: 1200, title: "Wellness Legend", emoji: "🏆", line: "Your plate is a masterclass." },
  { min: 800, title: "Nutrition Ninja", emoji: "🥷", line: "Fast hands, smart choices." },
  { min: 400, title: "Snack Smart", emoji: "🍎", line: "You know your greens from your grease." },
  { min: 150, title: "Health Rookie", emoji: "🌱", line: "Good start. Keep stacking those greens." },
  { min: 0, title: "Couch Potato", emoji: "🥔", line: "Every legend starts somewhere." },
];

export const tierFor = (score: number): Tier => TIERS.find((t) => score >= t.min) ?? TIERS[TIERS.length - 1];

export type RoundResult = {
  score: number;
  /** Healthy items caught. */
  caught: number;
  /** Junk items caught. */
  junk: number;
  /** Healthy items that hit the floor. */
  missed: number;
  bestCombo: number;
};
