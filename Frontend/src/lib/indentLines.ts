// What Tab (or, going back, Shift and Tab) does to the text of a plain editor:
// replace from..to with the text, then select start..end. Null is no change.
export const indentLines = (
  value: string,
  start: number,
  end: number,
  indent: string,
  back: boolean,
) => {
  if (!back && start === end) {
    const at = start + indent.length;
    return { from: start, to: start, text: indent, start: at, end: at };
  }

  const from = value.lastIndexOf("\n", start - 1) + 1;
  // A selection ending at the start of a line does not take that line in.
  const last = end > start && value[end - 1] === "\n" ? end - 1 : end;
  const next = value.indexOf("\n", last);
  const to = next === -1 ? value.length : next;

  const lines = value.slice(from, to).split("\n");
  const changed = lines.map((line) => {
    if (!back) return line ? indent + line : line;
    const spaces = /^(\t| *)/.exec(line)![0];
    return line.slice(Math.min(spaces.length, indent.length));
  });
  const text = changed.join("\n");
  if (text === lines.join("\n")) return null;

  const first = changed[0].length - lines[0].length;
  const all = text.length - (to - from);
  return {
    from,
    to,
    text,
    start: Math.max(from, start + first),
    end: Math.max(from, end + all),
  };
};
