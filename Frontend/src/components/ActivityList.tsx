import { Link } from "react-router-dom";
import type { Activity } from "../api/activity.api";

export default function ActivityList({ items }: { items: Activity[] }) {
  return (
    <ul className="divide-y divide-samurai-border dark:divide-ninja-border">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
        >
          <div className="min-w-0">
            <Link
              to="/mocks/reports"
              className="font-medium text-samurai-text underline-offset-4 hover:underline dark:text-ninja-text"
            >
              Mock interview: {item.detail?.roleCategory ?? "general"}
            </Link>
            <p className="text-sm text-samurai-muted dark:text-ninja-muted">
              {new Date(item.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
              {item.detail?.difficulty && `, ${item.detail.difficulty}`}
            </p>
          </div>

          {item.detail?.score !== undefined && (
            <p className="tabular-nums text-samurai-text dark:text-ninja-text">
              {item.detail.score} / 100
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
