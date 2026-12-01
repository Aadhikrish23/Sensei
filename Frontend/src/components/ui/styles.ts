// The one set of control styles used on every screen. Colours are the tokens in
// theme/colors.ts. Controls are 44px tall, big enough for a finger.
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const text = "text-fg";
export const muted = "text-muted";
// The hairline. It is also the default border colour, which is what "divide-y"
// draws with: a divide colour here would repaint the borders of a box's children.
export const divider = "border-line";

export const sectionTitle = `text-base font-semibold ${text}`;

// 16px on phones, so they don't zoom in on the field.
export const field = `min-h-11 rounded-lg border border-control bg-surface px-3 py-2 text-base leading-6 lg:text-[15px] ${text} placeholder:text-muted disabled:opacity-50 aria-[invalid=true]:border-danger ${focus}`;

export const primaryButton = `min-h-11 rounded-lg border border-accent bg-accent px-4 py-2 text-sm font-semibold text-on-accent enabled:hover:border-accent-hover enabled:hover:bg-accent-hover disabled:cursor-not-allowed disabled:border-line disabled:bg-raised disabled:text-muted ${focus}`;

export const button = `min-h-11 rounded-lg border border-control px-4 py-1.5 text-sm ${text} enabled:hover:bg-raised disabled:cursor-not-allowed disabled:border-line disabled:text-muted ${focus}`;

// The same, on a link.
export const primaryLink = `inline-flex items-center justify-center hover:border-accent-hover hover:bg-accent-hover ${primaryButton}`;
export const buttonLink = `inline-flex items-center justify-center hover:bg-raised ${button}`;

// A lesser action on a row, without a box.
export const quietButton = `min-h-11 min-w-11 shrink-0 rounded-lg px-3 text-sm text-muted enabled:hover:bg-raised enabled:hover:text-fg disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

// The same, on a link.
export const quietLink = `inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:bg-raised hover:text-fg ${focus}`;

// A button that is only an icon.
export const iconButton = `flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-fg ${focus}`;

// Links in prose and the way back.
export const link = `text-accent underline-offset-4 hover:underline ${focus}`;

// The title of something in a list.
export const itemLink = `${text} underline-offset-4 hover:underline ${focus}`;

export const summary = `flex w-fit cursor-pointer list-none items-center gap-1 text-sm text-muted hover:text-fg [&::-webkit-details-marker]:hidden [@media(pointer:coarse)]:min-h-11 ${focus}`;

// One surface, never placed inside another.
export const panel = `rounded-xl border ${divider} bg-surface p-5 sm:p-6`;

// A bordered block that sits on the page itself.
export const card = "rounded-xl border p-[18px]";

// The views of a section, in a header bar that has its own line.
export const headerTabs =
  "flex min-h-11 max-w-full gap-6 overflow-x-auto overflow-y-hidden [scrollbar-width:none]";

// A row of views within a page, the chosen one underlined. The hairline is an
// inset shadow, so a tab's own underline covers it in full.
export const tabList =
  "flex gap-6 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_theme(colors.line)] [scrollbar-width:none]";
export const tab = (selected: boolean) =>
  `flex shrink-0 items-center justify-center whitespace-nowrap border-b-2 pb-2.5 pt-1 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${
    selected ? `border-accent ${text}` : "border-transparent text-muted hover:text-fg"
  }`;
