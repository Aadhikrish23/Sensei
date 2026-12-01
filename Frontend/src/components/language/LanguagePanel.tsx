import { useEffect, useState } from "react";
import languageApi, { type Language } from "../../api/language.api";
import Skeleton from "../ui/Skeleton";
import { button, tab, tabList, text } from "../ui/styles";
import Conversation from "./Conversation";
import Flashcards from "./Flashcards";
import Placement from "./Placement";
import Quiz from "./Quiz";

const TOOLS = [
  "Flashcards",
  "Quiz",
  "Conversation",
  "Placement check",
] as const;
type Tool = (typeof TOOLS)[number];

// The practice tools of a language course.
export default function LanguagePanel({
  courseId,
  code,
  onLevel,
}: {
  courseId: string;
  code: string;
  onLevel: () => void;
}) {
  const [language, setLanguage] = useState<Language | null>(null);
  const [tool, setTool] = useState<Tool>("Flashcards");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    languageApi
      .languages()
      .then((all) => setLanguage(all.find((l) => l.code === code) ?? null))
      .catch(() => setFailed(true));
  }, [code, attempt]);

  if (!language) {
    return (
      <div className="rounded-xl border p-[18px]">
        {failed ? (
          <div role="alert" className="space-y-3">
            <p className={text}>The practice tools didn't load.</p>
            <button
              type="button"
              className={button}
              onClick={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          </div>
        ) : (
          <Skeleton label="Loading practice tools..." />
        )}
      </div>
    );
  }

  return (
    <section className="rounded-xl border">
      <div
        role="group"
        aria-label="Practice"
        // Two by two on a phone, where one row would hide the last tab.
        className={`${tabList} px-3 pt-2 max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-3 sm:px-[18px]`}
      >
        {TOOLS.map((name) => (
          <button
            key={name}
            aria-pressed={tool === name}
            onClick={() => setTool(name)}
            className={tab(tool === name)}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="p-3 sm:p-[18px]">
        {tool === "Flashcards" && (
          <Flashcards courseId={courseId} language={language} />
        )}
        {tool === "Quiz" && (
          <Quiz courseId={courseId} locale={language.speechLocale} />
        )}
        {tool === "Conversation" && (
          <Conversation courseId={courseId} language={language} />
        )}
        {tool === "Placement check" && (
          <Placement courseId={courseId} onLevel={onLevel} />
        )}
      </div>
    </section>
  );
}
