import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { ExternalLink } from "lucide-react";
import courseApi, {
  type Course,
  type Item,
  type ItemStatus,
} from "../../api/course.api";
import ConfirmButton from "../ui/ConfirmButton";
import {
  button,
  field,
  muted,
  text,
  itemLink,
  quietButton,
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
  managing,
}: {
  item: Item;
  run: Run;
  busy: boolean;
  // The roadmap is being edited.
  managing: boolean;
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

  const cut = item.title.lastIndexOf(" ") + 1;
  const leading = item.title.slice(0, cut);
  const lastWord = item.title.slice(cut);

  const flag = () =>
    run(async () => {
      await courseApi.flagItem(item.id);
      toast.success("Added to your backlog");
    });

  const checkLink = () => run(() => courseApi.checkLink(item.id));
  // Said after a button's words, so a list of them can be told apart.
  const context = <span className="sr-only">: {item.title}</span>;

  return (
    <li className="px-3 py-2 sm:px-[18px]">
      <div className="flex flex-wrap items-center gap-x-2 sm:flex-nowrap sm:gap-x-3">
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
          className={`${field} shrink-0 !py-1 lg:!text-sm`}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          {item.resourceUrl ? (
            <a
              href={item.resourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              // Padding on inline text: a taller target that moves nothing.
              className={`${itemLink} [@media(pointer:coarse)]:py-[13px]`}
            >
              {leading}
              {/* The mark never wraps away from the last word. */}
              <span className="whitespace-nowrap">
                {lastWord}
                <ExternalLink
                  size={13}
                  aria-hidden="true"
                  className="ml-1.5 inline align-baseline text-muted"
                />
              </span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <span className={text}>{item.title}</span>
          )}
          <span className={`ml-2 text-sm ${muted}`}>
            {item.type === "practice" && "Practice"}
          </span>
          {item.linkOk === false && (
            <span className="ml-2 inline-flex flex-wrap items-center gap-x-1 text-sm text-danger">
              Link did not respond
              <button
                type="button"
                disabled={busy}
                className={quietButton}
                onClick={checkLink}
              >
                Check link
                {context}
              </button>
            </span>
          )}
          {item.linkOk === true && (
            <span className={`ml-2 text-sm ${muted}`}>Link works</span>
          )}
        </div>

        {/* A line of their own on a phone. */}
        <div className="-mr-3 flex w-full justify-end sm:w-auto">
          <button
            type="button"
            disabled={busy}
            className={quietButton}
            onClick={flag}
          >
            Add to backlog
            {context}
          </button>
          {managing && (
            <button
              type="button"
              className={quietButton}
              aria-expanded={editing}
              aria-label={
                editing ? `Close editing ${item.title}` : `Edit ${item.title}`
              }
              onClick={startEditing}
            >
              {editing ? "Close" : "Edit"}
            </button>
          )}
        </div>
      </div>

      {managing && editing && (
        <form onSubmit={save} className="mt-2 max-w-3xl space-y-3 pb-2">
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
          <div className="flex flex-wrap items-center">
            <button type="submit" disabled={busy} className={`mr-2 ${button}`}>
              Save
            </button>
            <button
              type="button"
              disabled={busy}
              className={quietButton}
              onClick={() =>
                run(() => courseApi.updateItem(item.id, { move: "up" }))
              }
            >
              Move up
            </button>
            <button
              type="button"
              disabled={busy}
              className={quietButton}
              onClick={() =>
                run(() => courseApi.updateItem(item.id, { move: "down" }))
              }
            >
              Move down
            </button>
            {/* A link that failed already has this beside it. */}
            {item.resourceUrl && item.linkOk !== false && (
              <button
                type="button"
                disabled={busy}
                className={quietButton}
                onClick={checkLink}
              >
                Check link
              </button>
            )}
            <ConfirmButton
              quiet
              className="ml-auto"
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
