// Drawn by hand because browsers style <progress> their own way.
export default function ProgressBar({
  label,
  value,
  max,
}: {
  label: string;
  // Omit both for work of unknown length.
  value?: number;
  max?: number;
}) {
  const known = value !== undefined && max !== undefined;
  const percent = known && max ? (value / max) * 100 : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={known ? 0 : undefined}
      aria-valuemax={known ? max : undefined}
      aria-valuenow={known ? value : undefined}
      className="h-1 w-full overflow-hidden bg-line"
    >
      <div
        className={`h-full bg-accent transition-[width] duration-500 ${
          known ? "" : "w-full motion-safe:animate-pulse"
        }`}
        style={known ? { width: `${percent}%` } : undefined}
      />
    </div>
  );
}
