// The column that says a topic is weak; empty rows keep the bars in line.
export function WeakMark({ weak }: { weak: boolean }) {
  return (
    <span className="w-9 shrink-0 text-right font-semibold text-fg">
      {weak && "Weak"}
    </span>
  );
}

// A name, a thin bar and a score out of 10. A weak one has a white bar and
// says so.
export default function ScoreRow({
  label,
  score,
  weak = false,
  markColumn = false,
}: {
  label: string;
  score: number;
  weak?: boolean;
  // For a list where some rows may be marked weak.
  markColumn?: boolean;
}) {
  return (
    <li className="flex items-center gap-3">
      <span className="w-[116px] shrink-0 break-words">{label}</span>
      <span aria-hidden="true" className="h-1 flex-1 bg-line">
        <span
          className={`block h-1 ${weak ? "bg-fg" : "bg-accent"}`}
          style={{ width: `${score * 10}%` }}
        />
      </span>
      <span className="w-7 shrink-0 text-right tabular-nums">
        {score.toFixed(1)}
        <span className="sr-only"> out of 10</span>
      </span>
      {markColumn && <WeakMark weak={weak} />}
    </li>
  );
}
