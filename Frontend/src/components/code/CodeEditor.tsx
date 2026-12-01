import Editor, { type BeforeMount } from "@monaco-editor/react";
import type { Language } from "../../lib/sandbox/runCode";
import { colors } from "../../theme/colors";
import { divider, muted } from "../ui/styles";

const THEME = "sensei";

// The editor draws itself, so it takes the palette as plain values.
const defineTheme: BeforeMount = (monaco) =>
  monaco.editor.defineTheme(THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "8b8b94" },
      { token: "keyword", foreground: colors.accent.DEFAULT.slice(1) },
      { token: "string", foreground: "8fe3c0" },
      { token: "number", foreground: "f5c27a" },
      { token: "type", foreground: "9ecbff" },
    ],
    colors: {
      "editor.background": colors.surface,
      "editor.foreground": colors.fg,
      "editorLineNumber.foreground": "#8b8b94",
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
      focusBorder: colors.accent.DEFAULT,
    },
  });

// The one code editor used by practice, interview and later frontend rounds.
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
    <div className={`overflow-hidden rounded-lg border bg-surface ${divider}`}>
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
          tabSize: language === "python" ? 4 : 2,
          ariaLabel: "Code editor",
        }}
      />
    </div>
  );
}
