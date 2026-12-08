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

export const textToBlocks = (source: string): Block[] => {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ t: "p", text: paragraph.join(" ") });
    if (list.length) blocks.push({ t: "list", items: list });
    paragraph = [];
    list = [];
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
    const heading = line.match(/^#{1,3}\s+(.+)/);
    const bullet = line.match(/^[-*]\s+(.+)/);
    if (!line) flush();
    else if (heading) {
      flush();
      blocks.push({ t: "h", text: heading[1] });
    } else if (bullet) {
      if (paragraph.length) flush();
      list.push(bullet[1]);
    } else {
      if (list.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
};
