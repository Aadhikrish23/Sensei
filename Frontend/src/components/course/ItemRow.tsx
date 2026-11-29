import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import courseApi, {
  type Course,
  type Item,
  type ItemStatus,
} from "../../api/course.api";
import ConfirmButton from "../ui/ConfirmButton";
import {
  button,
  field,
  link,
  muted,
  primaryButton,
  text,
} from "../ui/styles";

const STATUSES: { value: ItemStatus; label: string }[] = [
  { value: "NOT_STARTED", label: "Not started" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "DONE", label: "Done" },
];

// Runs a change and shows the course it returns.
export type Run = (change: () => Promise<Course | void>) => Promise<void>;

export default function ItemRow({
  item,
  run,
  busy,
}: {
  item: Item;
  run: Run;
  busy: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [resourceUrl, setResourceUrl] = useState(item.resourceUrl ?? "");

  const startEditing = () => {
    setTitle(item.title);
    setResourceUrl(item.resourceUrl ?? "");
    setEditing(!editing);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const course = await courseApi.updateItem(item.id, {
        title,
        resourceUrl,
      });
      setEditing(false);
      return course;
    });
  };

  const flag = () =>
    run(async () => {
      await courseApi.flagItem(item.id);
      toast.success("Added to your backlog");
    });

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label={`Status of ${item.title}`}
          value={item.status}
          disabled={busy}
          onChange={(e) =>
            run(() =>
              courseApi.updateItem(item.id, {
                status: e.target.value as ItemStatus,
              }),
            )
          }
          className={`${field} !py-1 !text-sm`}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <div className="min-w-0 flex-1 basis-48 break-words">
          {item.resourceUrl ? (
            <a
              href={item.resourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              {item.title}
            </a>
          ) : (
            <span className={text}>{item.title}</span>
          )}
          <span className={`ml-2 text-sm ${muted}`}>
            {item.type === "practice" && "Practice"}
          </span>
          {item.linkOk === false && (
            <span className="ml-2 text-sm text-red-700 dark:text-red-400">
              Link did not respond
            </span>
          )}
          {item.linkOk === true && (
            <span className={`ml-2 text-sm ${muted}`}>Link works</span>
          )}
        </div>

        <button
          type="button"
          className={button}
          aria-expanded={editing}
          aria-label={`Edit ${item.title}`}
          onClick={startEditing}
        >
          {editing ? "Close" : "Edit"}
        </button>
      </div>

      {editing && (
        <form onSubmit={save} className="mt-3 space-y-3">
          <label className={`block text-sm ${text}`}>
            Title
            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`${field} mt-1 w-full`}
            />
          </label>
          <label className={`block text-sm ${text}`}>
            Resource link
            <input
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://"
              className={`${field} mt-1 w-full`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={primaryButton}>
              Save
            </button>
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() =>
                run(() => courseApi.updateItem(item.id, { move: "up" }))
              }
            >
              Move up
            </button>
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() =>
                run(() => courseApi.updateItem(item.id, { move: "down" }))
              }
            >
              Move down
            </button>
            {item.resourceUrl && (
              <button
                type="button"
                disabled={busy}
                className={button}
                onClick={() => run(() => courseApi.checkLink(item.id))}
              >
                Check link
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={flag}
            >
              Add to backlog
            </button>
            <ConfirmButton
              label="Delete item"
              confirmLabel="Press again to delete"
              disabled={busy}
              onConfirm={() => run(() => courseApi.removeItem(item.id))}
            />
          </div>
        </form>
      )}
    </li>
  );
}
