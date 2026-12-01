// The Sensei mark: an S-shaped path and where you are on it.
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="shrink-0"
    >
      <path
        d="M72 22H40a14 14 0 0 0 0 28h20a14 14 0 0 1 0 28H28"
        fill="none"
        className="stroke-accent"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <circle cx="90" cy="22" r="8" className="fill-fg" />
    </svg>
  );
}

// The mark beside the name.
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span
        className="font-semibold leading-none text-fg"
        // A little over half the height of the mark, and never so small that
        // the "i" reads as an "l".
        style={{ fontSize: Math.max(17, Math.round(size * 0.62)) }}
      >
        Sensei
      </span>
    </span>
  );
}
