import { useState } from "react";
import { createPortal } from "react-dom";
import problemApi, { type Complexity } from "../../api/problem.api";
import type { Language } from "../../lib/sandbox/runCode";
import { button, card, muted, text } from "../ui/styles";

export default function ComplexityPanel({
  problemId,
  language,
  code,
  slot,
}: {
  problemId: string;
  language: Language;
  code: string;
  // Where the answer is shown; the button stays where this is placed.
  slot: HTMLElement | null;
}) {
  // Kept with the code it describes, so an edit never leaves a stale answer up.
  const [analysis, setAnalysis] = useState<{
    key: string;
    result: Complexity;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const key = `${language}\n${code}`;
  const result = analysis?.key === key ? analysis.result : null;

  const analyze = async () => {
    setBusy(true);
    setFailed(false);
    try {
      setAnalysis({
        key,
        result: await problemApi.complexity(problemId, language, code),
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`${button} sm:ml-auto`}
        disabled={busy || !code.trim()}
        onClick={analyze}
      >
        {busy ? "Analyzing..." : "Analyze complexity"}
      </button>

      {slot &&
        createPortal(
          <div aria-live="polite">
            {failed && !busy && (
              <p role="alert" className={`${card} ${text}`}>
                We couldn't analyze the code. Please try again.
              </p>
            )}
            {result && !result.analyzable && (
              <p className={`${card} ${text}`}>
                This code can't be analyzed yet. {result.reason}
              </p>
            )}
            {result?.analyzable && (
              <div className={`space-y-3 ${card} ${text}`}>
                <dl className="grid grid-cols-2 gap-3">
                  {(["time", "space"] as const).map((kind) => (
                    <div key={kind}>
                      <dt className={`text-sm ${muted}`}>
                        {kind === "time" ? "Time" : "Extra space"}
                      </dt>
                      <dd className="break-words font-mono text-lg font-semibold">
                        {result[kind]}
                      </dd>
                      <dd className={`break-words text-sm ${muted}`}>
                        Reference solution: {result.reference[kind]}
                      </dd>
                    </div>
                  ))}
                </dl>
                {result.variables && (
                  <p className="break-words text-sm">{result.variables}</p>
                )}
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {result.steps.map((step, i) => (
                    <li key={i} className="break-words">
                      {step}
                    </li>
                  ))}
                </ul>
                <p className={`text-sm ${muted}`}>
                  Worst case, worked out by AI from the code, with hash lookups
                  counted as O(1). Space leaves out the input and the returned
                  result. Check the steps if an answer surprises you.
                </p>
              </div>
            )}
          </div>,
          slot,
        )}
    </>
  );
}
