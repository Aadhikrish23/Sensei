import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import activityApi, { type Activity } from "../api/activity.api";
import ActivityList from "../components/ActivityList";
import EmptyState from "../components/ui/EmptyState";

const groupByDay = (items: Activity[]) => {
  const days = new Map<string, Activity[]>();

  for (const item of items) {
    // The viewer's own calendar day.
    const day = new Date(item.createdAt).toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    days.set(day, [...(days.get(day) ?? []), item]);
  }

  return [...days];
};

export default function Reviews() {
  const [items, setItems] = useState<Activity[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    activityApi
      .list(200)
      .then(setItems)
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-samurai-text dark:text-ninja-text">
          Reviews
        </h1>
        <p className="text-samurai-muted dark:text-ninja-muted">
          What you did, day by day. It is recorded automatically.
        </p>
      </div>

      {failed ? (
        <p role="alert" className="text-samurai-text dark:text-ninja-text">
          We couldn't load your activity. Reload the page to try again.
        </p>
      ) : items === null ? (
        <p role="status" className="text-samurai-muted dark:text-ninja-muted">
          Loading...
        </p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Nothing to review yet"
          description="Finish a mock interview and it will appear here."
        />
      ) : (
        groupByDay(items).map(([day, entries]) => (
          <section key={day}>
            <h2 className="text-lg font-semibold text-samurai-text dark:text-ninja-text">
              {day}
            </h2>
            <ActivityList items={entries} />
          </section>
        ))
      )}
    </div>
  );
}
