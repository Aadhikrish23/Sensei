// Shared control styles for the course and backlog screens.
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-samurai-primary dark:focus-visible:outline-ninja-accent";

export const text = "text-samurai-text dark:text-ninja-text";
export const muted = "text-samurai-muted dark:text-ninja-muted";
export const divider = "border-samurai-border dark:border-ninja-border";

export const field = `rounded-lg border ${divider} bg-white px-3 py-2 text-base ${text} dark:bg-[#111116] ${focus}`;

export const primaryButton = `rounded-lg bg-samurai-primary px-4 py-2 font-medium text-white hover:bg-samurai-primaryHover disabled:cursor-not-allowed disabled:opacity-50 dark:bg-ninja-primary dark:hover:bg-ninja-primaryHover ${focus}`;

export const button = `rounded-lg border ${divider} px-3 py-1.5 text-sm ${text} hover:bg-samurai-border/50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-ninja-border ${focus}`;

export const link = `text-samurai-primary underline-offset-4 hover:underline dark:text-ninja-accent ${focus}`;
