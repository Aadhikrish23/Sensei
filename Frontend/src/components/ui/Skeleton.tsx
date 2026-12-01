// Grey lines where something is on its way. Only the label is read out.
export default function Skeleton({
  label,
  lines = 3,
}: {
  label: string;
  lines?: number;
}) {
  return (
    <div role="status" className="space-y-2.5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`block h-3 rounded-md bg-raised motion-safe:animate-pulse [dialog_&]:bg-line ${
            i % 2 ? "w-3/5" : "w-4/5"
          }`}
        />
      ))}
    </div>
  );
}
