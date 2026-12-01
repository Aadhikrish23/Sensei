import { type ResumeAnalysis } from "../types/resumes.types";
import { muted, sectionTitle } from "./ui/styles";

// "work_experience" reads as "Work experience".
const heading = (key: string) => {
  const words = key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
};

const line = (item: unknown): string =>
  Array.isArray(item)
    ? item.map(line).filter(Boolean).join(", ")
    : item && typeof item === "object"
      ? Object.values(item).map(line).filter(Boolean).join(". ")
      : String(item ?? "");

export default function AIAnalysisViewer({
  title,
  data,
}: {
  title: string;
  data: ResumeAnalysis;
}) {
  // Fields the document didn't mention are left out.
  const filled = Object.entries(data).filter(([, value]) => line(value));

  return (
    <div className="space-y-4">
      <h2 className={`pr-12 ${sectionTitle}`}>{title}</h2>
      <dl className="divide-y border-t">
        {filled.map(([key, value]) => (
          <div key={key} className="space-y-1 py-3 last:pb-0">
            <dt className={`text-sm ${muted}`}>{heading(key)}</dt>
            {Array.isArray(value) && typeof value[0] === "object" ? (
              value.map((item, i) => (
                <dd key={i} className="break-words">
                  {line(item)}
                </dd>
              ))
            ) : (
              <dd className="break-words">{line(value)}</dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}
