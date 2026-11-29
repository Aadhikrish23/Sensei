import Editor from "@monaco-editor/react";
import type { Language } from "../../lib/sandbox/runCode";
import { divider, muted } from "../ui/styles";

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
  const dark = document.documentElement.classList.contains("dark");

  return (
    <div className={`overflow-hidden rounded-lg border ${divider}`}>
      <Editor
        height="420px"
        language={language}
        // A separate model per language keeps each one's undo history.
        path={`solution.${language === "python" ? "py" : "js"}`}
        value={value}
        theme={dark ? "vs-dark" : "light"}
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
