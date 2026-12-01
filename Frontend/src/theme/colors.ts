// The one palette; the app is dark only. Tailwind builds its classes from this,
// and the code editor and toasts, which need plain values, read it too.
export const colors = {
  page: "#0b0b0c",
  surface: "#141416",
  // Selected rows, hover and anything lifted off a surface.
  raised: "#1c1c1f",
  // Hairlines between things.
  line: "#29292d",
  // The edge of something that can be used.
  control: "#64646c",
  fg: "#f4f4f5",
  muted: "#a1a1aa",
  accent: { DEFAULT: "#c8f542", hover: "#d8ff63" },
  "on-accent": "#141a00",
  danger: "#f87171",
};

// Code in the editor. Keywords take the accent.
export const syntax = {
  comment: "#8b8b94",
  string: "#8fe3c0",
  number: "#f5c27a",
  type: "#9ecbff",
};
