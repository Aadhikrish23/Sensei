import { muted, primaryButton, button } from "../ui/styles";
import type { GroupStats } from "./groupStats";

// A short mock on one group. It opens once enough of the group is done, so it
// tests what was practised and not a blank page.
export default function CheckpointPanel({
  stats,
  busy,
  onStart,
  heading = "h3",
}: {
  stats: GroupStats;
  busy: boolean;
  onStart: () => void;
  heading?: "h2" | "h3";
}) {
  const left = Math.max(0, stats.unlockAt - stats.done);
  const open = left === 0;
  const Heading = heading;

  return (
    <section
      aria-label="Checkpoint"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-surface px-5 py-[18px]"
    >
      <div className="min-w-0 flex-[1_1_320px]">
        <Heading className="text-base font-semibold">
          Checkpoint: a 15-minute mock on this group
        </Heading>
        <p className={muted}>
          {open
            ? "Questions come only from what you studied here. Misses can go to your backlog."
            : `Opens after ${stats.unlockAt} ${stats.noun}. ${left} to go.`}
        </p>
      </div>
      <button
        type="button"
        className={open ? primaryButton : button}
        disabled={!open || busy}
        onClick={onStart}
      >
        {busy ? "Starting..." : "Start checkpoint"}
      </button>
    </section>
  );
}
