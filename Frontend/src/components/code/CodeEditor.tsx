import Editor, { type BeforeMount } from "@monaco-editor/react";
import type { Language } from "../../lib/sandbox/runCode";
import { colors, syntax } from "../../theme/colors";
import { muted } from "../ui/styles";

const THEME = "sensei";

// Nested bracket pairs take these in turn.
const BRACKETS = [colors.muted, colors.fg, colors.accent.DEFAULT];

// The editor draws itself, so it takes the palette as plain values.
const defineTheme: BeforeMount = (monaco) =>
  monaco.editor.defineTheme(THEME, {
    base: "vs-dark",
    inherit: true,
    rules: Object.entries({
      comment: syntax.comment,
      keyword: colors.accent.DEFAULT,
      string: syntax.string,
      number: syntax.number,
      type: syntax.type,
      delimiter: colors.muted,
    }).map(([token, colour]) => ({ token, foreground: colour.slice(1) })),
    colors: {
      "editor.background": colors.surface,
      "editor.foreground": colors.fg,
      "editorLineNumber.foreground": syntax.comment,
      "editorLineNumber.activeForeground": colors.fg,
      "editor.lineHighlightBackground": colors.raised,
      "editor.lineHighlightBorder": colors.raised,
      "editor.selectionBackground": `${colors.accent.DEFAULT}40`,
      "editor.inactiveSelectionBackground": `${colors.accent.DEFAULT}26`,
      "editorCursor.foreground": colors.accent.DEFAULT,
      "editorIndentGuide.background1": colors.line,
      "editorIndentGuide.activeBackground1": colors.control,
      "editorWidget.background": colors.raised,
      "editorWidget.border": colors.line,
      "editorSuggestWidget.selectedBackground": colors.line,
      "editorBracketMatch.background": `${colors.accent.DEFAULT}26`,
      "editorBracketMatch.border": colors.control,
      ...Object.fromEntries(
        [0, 1, 2, 3, 4, 5].map((i) => [
          `editorBracketHighlight.foreground${i + 1}`,
          BRACKETS[i % BRACKETS.length],
        ]),
      ),
      "editorBracketHighlight.unexpectedBracket.foreground": colors.danger,
      focusBorder: colors.accent.DEFAULT,
    },
  });

// The one code editor used by practice, interview and later frontend rounds.
// It sits between the hairlines of the box that holds it.
export default function CodeEditor({
  language,
  value,
  onChange,
  readOnly,
}: {
  language: Language;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="border-y bg-surface">
      <Editor
        height="420px"
        language={language}
        value={value}
        theme={THEME}
        beforeMount={defineTheme}
        onChange={(next) => onChange(next ?? "")}
        loading={<p className={muted}>Loading editor...</p>}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 14,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          padding: { top: 12, bottom: 12 },
          tabSize: language === "python" ? 4 : 2,
          ariaLabel: "Code editor",
        }}
      />
    </div>
  );
}
