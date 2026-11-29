// Links are rendered in the browser, so only web addresses are ever stored.
// "javascript:" and "data:" URLs would run code when clicked.
export const toWebUrl = (value: unknown): string | null => {
  if (typeof value !== "string" || value.length > 2000) return null;

  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
};
