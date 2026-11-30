// The one set of control styles used on every screen.
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-samurai-primary dark:focus-visible:outline-ninja-accent";

export const text = "text-samurai-text dark:text-ninja-text";
export const muted = "text-samurai-muted dark:text-ninja-muted";
// Colours both borders and the lines "divide-y" draws between list rows.
export const divider =
  "border-samurai-border divide-samurai-border dark:border-ninja-border dark:divide-ninja-border";

export const pageTitle = `text-3xl font-bold ${text}`;
export const sectionTitle = `text-lg font-semibold ${text}`;

export const field = `rounded-lg border ${divider} bg-white px-3 py-2 text-base ${text} placeholder:text-samurai-muted dark:bg-[#111116] dark:placeholder:text-ninja-muted ${focus}`;

export const primaryButton = `rounded-lg bg-samurai-primary px-4 py-2 font-medium text-white hover:bg-samurai-primaryHover disabled:cursor-not-allowed disabled:opacity-50 dark:bg-ninja-primary dark:hover:bg-ninja-primaryHover ${focus}`;

export const button = `rounded-lg border border-[#c9bfa9] bg-samurai-card px-3 py-1.5 text-sm dark:border-[#45454f] dark:bg-ninja-card ${text} hover:bg-samurai-border/50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-ninja-border ${focus}`;

export const link = `text-samurai-primary underline-offset-4 hover:underline dark:text-ninja-accent ${focus}`;

// One surface, never placed inside another.
export const panel = `rounded-xl border ${divider} bg-samurai-card p-5 sm:p-6 dark:bg-ninja-card`;
