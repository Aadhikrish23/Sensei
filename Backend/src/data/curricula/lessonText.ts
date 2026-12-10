import type { Block } from "./lesson.types.js";

// Turns plain lesson text, as people write it in a spreadsheet cell or an AI
// writes it, into lesson blocks. Understood:
//   "## Heading" or "# Heading"   a heading
//   "- item" or "* item"          list lines (a run of them is one list)
//   ``` ... ```                   a code block; the word after the fence is the language
//   anything else                 a paragraph; a blank line ends it
// Nothing here is HTML, so text can never become markup on the page.

const CODE_LANGS = new Set(["python", "javascript", "typescript", "java", "cpp", "go", "sql", "text"]);

export const codeLang = (value: string | undefined) => {
  const lang = (value ?? "").trim().toLowerCase();
  const alias: Record<string, string> = { js: "javascript", ts: "typescript", py: "python", "c++": "cpp" };
  const named = alias[lang] ?? lang;
  return (CODE_LANGS.has(named) ? named : "text") as Extract<Block, { t: "code" }>["lang"];
};

// "| a | b |" as ["a", "b"]. A backslash keeps a pipe (or itself) in a cell.
const cells = (line: string) => {
  const out = [""];
  for (let i = 1; i < line.length; i++) {
    if (line[i] === "\\" && (line[i + 1] === "|" || line[i + 1] === "\\")) out[out.length - 1] += line[++i];
    else if (line[i] === "|") out.push("");
    else out[out.length - 1] += line[i];
  }
  // The closing pipe leaves an empty piece behind.
  if (line.endsWith("|")) out.pop();
  return out.map((c) => c.trim());
};

const isRow = (line = "") => line.length > 1 && line.startsWith("|") && line.endsWith("|");

export const textToBlocks = (source: string): Block[] => {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];
  let cards: { title: string; text: string }[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ t: "p", text: paragraph.join(" ") });
    if (list.length) blocks.push({ t: "list", items: list });
    if (cards.length) blocks.push({ t: "cards", items: cards });
    paragraph = [];
    list = [];
    cards = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const fence = line.match(/^```\s*([\w+-]*)/);
    if (fence) {
      flush();
      const code: string[] = [];
      // Keep the code's own indentation; an unclosed fence runs to the end.
      while (++i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i]);
      // An empty fence has nothing to show.
      if (code.join("").trim()) {
        blocks.push({ t: "code", lang: codeLang(fence[1]), text: code.join("\n") });
      }
      continue;
    }
    // A table: rows between pipes, the first one the headings, with an
    // optional "Table: caption" line above.
    const caption = line.match(/^Table:\s*(.+)/);
    if (isRow(line) || (caption && isRow(lines[i + 1]?.trim()))) {
      flush();
      const rows: string[][] = [];
      for (let at = caption ? i + 1 : i; isRow(lines[at]?.trim()); at++) {
        rows.push(cells(lines[at].trim()));
        i = at;
      }
      // The |---|---| line people type under the headings says nothing.
      const [head, ...body] = rows.filter((r, n) => n !== 1 || !r.every((c) => /^:?-{3,}:?$/.test(c)));
      blocks.push({ t: "table", caption: caption?.[1] ?? "Table", head, rows: body });
      continue;
    }
    const card = line.match(/^::\s+(.+?)\s+::\s+(.+)/);
    if (card) {
      if (paragraph.length || list.length) flush();
      cards.push({ title: card[1], text: card[2] });
      continue;
    }
    const heading = line.match(/^#{1,3}\s+(.+)/);
    const bullet = line.match(/^[-*]\s+(.+)/);
    if (!line) flush();
    else if (heading) {
      flush();
      blocks.push({ t: "h", text: heading[1] });
    } else if (bullet) {
      if (paragraph.length || cards.length) flush();
      list.push(bullet[1]);
    } else {
      if (list.length || cards.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
};
