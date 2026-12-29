import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Editor, { loader, type BeforeMount } from "@monaco-editor/react";
import type { Language } from "../../lib/sandbox/runCode";
import { editorEnvironment } from "../../lib/sandbox/place";
import { indentLines } from "../../lib/indentLines";
import { colors, syntax } from "../../theme/colors";
import { muted, quietButton, text } from "../ui/styles";

const THEME = "sensei";

// Nested bracket pairs take these in turn.
const BRACKETS = [colors.muted, colors.fg, colors.accent.DEFAULT];

// The editor draws itself, so it takes the palette as plain values.
const defineTheme: BeforeMount = (monaco) => {
  const environment = editorEnvironment();
  if (environment) Object.assign(window, { MonacoEnvironment: environment });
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
};

// The editor is downloaded when it is first needed. One that has not arrived by
// then is on a network that blocks it or is too slow for it.
const LOAD_LIMIT_MS = 15000;

// Whether to draw the full editor, or a plain box that always works.
const useEditor = () => {
  const [state, setState] = useState<"loading" | "full" | "plain">("loading");

  useEffect(() => {
    // Whichever comes first stays: nobody's typing is interrupted by a swap.
    const settle = (next: "full" | "plain") =>
      setState((current) => (current === "loading" ? next : current));
    const timer = setTimeout(() => settle("plain"), LOAD_LIMIT_MS);
    const loading = loader.init();
    loading.then(
      () => settle("full"),
      (error) => {
        if (error?.type === "cancelation") return;
        console.error(error);
        settle("plain");
      },
    );
    return () => {
      clearTimeout(timer);
      loading.cancel();
    };
  }, []);

  return state;
};

// Always works. Tab indents, as in the full editor, so Escape lets it go on to
// the next control.
function PlainEditor({
  value,
  onChange,
  readOnly,
  indent,
}: {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  indent: string;
}) {
  const leaving = useRef(false);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") leaving.current = true;
    if (event.key === "Escape" || event.key === "Shift") return;
    const leave = leaving.current;
    leaving.current = false;
    if (event.key !== "Tab" || leave || readOnly) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    event.preventDefault();
    const box = event.currentTarget;
    const change = indentLines(
      box.value,
      box.selectionStart,
      box.selectionEnd,
      indent,
      event.shiftKey,
    );
    if (!change) return;
    box.setSelectionRange(change.from, change.to);
    // Typed in by the browser, so undo still works.
    if (!document.execCommand("insertText", false, change.text)) {
      box.setRangeText(change.text);
      onChange(box.value);
    }
    box.setSelectionRange(change.start, change.end);
  };

  return (
    <>
      <textarea
        aria-label="Code editor"
        aria-describedby={readOnly ? undefined : "plain-editor-keys"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => {
          leaving.current = false;
        }}
        readOnly={readOnly}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        className={`block h-[380px] w-full resize-y bg-surface p-3 font-mono text-base leading-6 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:text-sm ${text}`}
      />
      {!readOnly && (
        <p id="plain-editor-keys" className={`border-t px-3 py-1 text-sm ${muted}`}>
          Tab indents. To leave the editor with the keyboard, press Escape, then
          Tab.
        </p>
      )}
    </>
  );
}

// The one code editor used by practice, interview and later frontend rounds.
// It sits between the hairlines of the box that holds it.
export default function CodeEditor({
  language,
  value,
  onChange,
  onReady,
  readOnly,
}: {
  language: Language;
  value: string;
  onChange: (value: string) => void;
  // There is something to type in, whichever editor it is.
  onReady: () => void;
  readOnly?: boolean;
}) {
  const state = useEditor();

  useEffect(() => {
    if (state !== "loading") onReady();
  }, [state, onReady]);

  if (state === "loading") {
    return (
      <div className="flex h-[420px] items-center justify-center border-y bg-surface">
        <p role="status" className={muted}>
          Loading editor...
        </p>
      </div>
    );
  }

  if (state === "plain") {
    return (
      <div className="border-y bg-surface">
        <div role="status" className="flex flex-wrap items-center gap-x-2 border-b px-3 py-1">
          <p className={`text-sm ${text}`}>
            The full editor could not be downloaded, so this is a plain one. Your
            code is kept.
          </p>
          <button
            type="button"
            className={`${quietButton} -ml-3`}
            onClick={() => window.location.reload()}
          >
            Reload to try again
          </button>
        </div>
        <PlainEditor
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          indent={language === "python" ? "    " : "  "}
        />
      </div>
    );
  }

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
