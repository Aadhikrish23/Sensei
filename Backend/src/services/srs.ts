// Spaced repetition (a small version of SM-2).
export type Grade = "again" | "hard" | "good" | "easy";

export type CardSchedule = { ease: number; intervalDays: number; reps: number };

const MIN_EASE = 1.3;
const MAX_INTERVAL_DAYS = 365;
// A forgotten card comes back within the same session.
export const AGAIN_MINUTES = 10;

export const schedule = (
  card: CardSchedule,
  grade: Grade,
  now = new Date(),
): CardSchedule & { dueAt: Date } => {
  if (grade === "again") {
    return {
      ease: Math.max(MIN_EASE, card.ease - 0.2),
      intervalDays: 0,
      reps: 0,
      dueAt: new Date(now.getTime() + AGAIN_MINUTES * 60000),
    };
  }

  const ease = Math.max(
    MIN_EASE,
    card.ease + { hard: -0.15, good: 0, easy: 0.15 }[grade],
  );

  const growth = { hard: 1.2, good: ease, easy: ease * 1.3 }[grade];
  // The first two successes use fixed steps; after that intervals multiply.
  const base =
    card.reps === 0 ? (grade === "easy" ? 3 : 1)
    : card.reps === 1 ? (grade === "hard" ? 3 : grade === "easy" ? 8 : 6)
    : Math.max(card.intervalDays + 1, Math.round(card.intervalDays * growth));
  const intervalDays = Math.min(MAX_INTERVAL_DAYS, base);

  return {
    ease,
    intervalDays,
    reps: card.reps + 1,
    dueAt: new Date(now.getTime() + intervalDays * 86400000),
  };
};
