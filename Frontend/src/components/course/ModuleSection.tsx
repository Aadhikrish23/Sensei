import { useId, useState, type FormEvent } from "react";
import { ChevronRight } from "lucide-react";
import courseApi, { type CourseModule } from "../../api/course.api";
import ConfirmButton from "../ui/ConfirmButton";
import { button, field, muted, quietButton, text } from "../ui/styles";
import ItemRow, { type Run } from "./ItemRow";

export default function ModuleSection({
  module,
  run,
  busy,
  managing,
  initiallyOpen,
}: {
  module: CourseModule;
  run: Run;
  busy: boolean;
  // The roadmap is being edited.
  managing: boolean;
  initiallyOpen: boolean;
}) {
  // A module with nothing in it yet opens, ready for its first item.
  const [open, setOpen] = useState(
    () => initiallyOpen || !module.items.length,
  );
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(module.title);
  const [newItem, setNewItem] = useState("");
  const body = useId();

  const rename = (event: FormEvent) => {
    event.preventDefault();
    run(() => courseApi.updateModule(module.id, { title }));
  };

  const addItem = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const course = await courseApi.addItem(module.id, { title: newItem });
      setNewItem("");
      return course;
    });
  };

  const done = module.items.filter((i) => i.status === "DONE").length;

  return (
    <div className="border-t">
      <div className="flex items-center gap-2 pr-1">
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={body}
            onClick={() => setOpen(!open)}
            className={`flex min-h-12 w-full items-center gap-2 px-3 py-2 text-left font-semibold hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-[18px] ${text}`}
          >
            <ChevronRight
              size={16}
              aria-hidden="true"
              className={`shrink-0 text-muted ${open ? "rotate-90" : ""}`}
            />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{module.title}</span>
            <span className={`shrink-0 text-sm font-normal tabular-nums ${muted}`}>
              {done} of {module.items.length}
              <span className="sr-only"> done</span>
            </span>
          </button>
        </h3>
        {managing && (
          <button
            type="button"
            className={quietButton}
            aria-expanded={editing}
            aria-label={
              editing
                ? `Close editing module ${module.title}`
                : `Edit module ${module.title}`
            }
            onClick={() => {
              setTitle(module.title);
              setEditing(!editing);
            }}
          >
            {editing ? "Close" : "Edit module"}
          </button>
        )}
      </div>

      {managing && editing && (
        <div className="space-y-3 border-t bg-surface px-3 py-3 sm:px-[18px]">
          <form onSubmit={rename} className="flex max-w-xl flex-wrap gap-2">
            <input
              required
              maxLength={200}
              aria-label="Module title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`${field} min-w-0 flex-1`}
            />
            <button type="submit" disabled={busy} className={button}>
              Rename
            </button>
          </form>
          {/* Pulled out by the buttons' padding, so their words line up. */}
          <div className="-mx-3 flex flex-wrap items-center">
            <button
              type="button"
              disabled={busy}
              className={quietButton}
              onClick={() =>
                run(() => courseApi.updateModule(module.id, { move: "up" }))
              }
            >
              Move up
            </button>
            <button
              type="button"
              disabled={busy}
              className={quietButton}
              onClick={() =>
                run(() => courseApi.updateModule(module.id, { move: "down" }))
              }
            >
              Move down
            </button>
            <ConfirmButton
              quiet
              label="Redraft unstarted items"
              confirmLabel="Press again to replace them"
              disabled={busy}
              onConfirm={() =>
                run(() => courseApi.regenerateModule(module.id))
              }
            />
            <ConfirmButton
              quiet
              className="ml-auto"
              label="Delete module"
              confirmLabel="Press again to delete"
              disabled={busy}
              onConfirm={() => run(() => courseApi.removeModule(module.id))}
            />
          </div>
        </div>
      )}

      <div id={body} hidden={!open}>
        <ul className="divide-y border-t">
          {module.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              run={run}
              busy={busy}
              managing={managing}
            />
          ))}
        </ul>

        {managing && (
          <form
            onSubmit={addItem}
            className="flex max-w-xl flex-wrap gap-2 px-3 py-3 sm:px-[18px]"
          >
            <input
              required
              maxLength={200}
              aria-label={`New item in ${module.title}`}
              placeholder="Add an item"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              className={`${field} min-w-0 flex-1`}
            />
            <button type="submit" disabled={busy} className={button}>
              Add
            </button>
          </form>
        )}

        {!managing && !module.items.length && (
          <p className={`px-3 py-3 sm:px-[18px] ${muted}`}>
            No items yet. Add them with Edit roadmap.
          </p>
        )}
      </div>
    </div>
  );
}
