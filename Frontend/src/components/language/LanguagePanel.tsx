import { useEffect, useState } from "react";
import languageApi, { type Language } from "../../api/language.api";
import { muted, tab, tabList } from "../ui/styles";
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

  useEffect(() => {
    languageApi
      .languages()
      .then((all) => setLanguage(all.find((l) => l.code === code) ?? null))
      .catch(console.error);
  }, [code]);

  if (!language) {
    return (
      <p role="status" className={muted}>
        Loading practice tools...
      </p>
    );
  }

  return (
    <section className="space-y-5">
      <div role="group" aria-label="Practice" className={tabList}>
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
    </section>
  );
}
