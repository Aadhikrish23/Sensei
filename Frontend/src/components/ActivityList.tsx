import { Link } from "react-router-dom";
import type { Activity } from "../api/activity.api";
import { itemLink } from "./ui/styles";

const LANGUAGE_TYPES = ["CARDS_REVIEWED", "QUIZ_COMPLETED", "CONVERSATION"];

const describe = ({ type, detail }: Activity) =>
  LANGUAGE_TYPES.includes(type)
    ? {
        title: detail?.title ?? "Language practice",
        context: "language",
        to: "/courses",
      }
    : type === "PROBLEM_SOLVED"
    ? {
        title: `Solved: ${detail?.title ?? "coding problem"}`,
        context: "coding",
        to: detail?.problemId?.startsWith("react:")
          ? `/frontend/${detail.problemId.slice(6)}`
          : detail?.problemId
            ? `/coding/${detail.problemId}`
            : "/mocks/coding",
      }
    : type === "ITEM_COMPLETED"
    ? {
        title: `Finished: ${detail?.title ?? "course item"}`,
        context: detail?.courseName,
        to: "/courses",
      }
    : {
        title: `Mock interview: ${detail?.roleCategory ?? "general"}`,
        context: detail?.difficulty,
        to: "/mocks/reports",
      };

export default function ActivityList({
  items,
  withDate,
}: {
  items: Activity[];
  withDate?: boolean;
}) {
  return (
    <ul className="divide-y">
      {items.map((item) => {
        const { title, context, to } = describe(item);

        return (
          <li
            key={item.id}
            className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
          >
            <div className="min-w-0">
              <Link
                to={to}
                className={`break-words font-medium ${itemLink}`}
              >
                {title}
              </Link>
              <p className="text-sm text-muted">
                {withDate &&
                  `${new Date(item.createdAt).toLocaleDateString([], { dateStyle: "medium" })}, `}
                {new Date(item.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {context && `, ${context}`}
              </p>
            </div>

            {item.detail?.score !== undefined && (
              <p className="tabular-nums text-fg">
                {item.detail.score} / 100
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
