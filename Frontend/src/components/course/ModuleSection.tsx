import { useState, type FormEvent } from "react";
import courseApi, { type CourseModule } from "../../api/course.api";
import ConfirmButton from "../ui/ConfirmButton";
import {
  button,
  divider,
  field,
  muted,
  quietButton,
  sectionTitle,
} from "../ui/styles";
import ItemRow, { type Run } from "./ItemRow";

export default function ModuleSection({
  module,
  run,
  busy,
}: {
  module: CourseModule;
  run: Run;
  busy: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(module.title);
  const [newItem, setNewItem] = useState("");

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
    <section>
      <div
        className={`flex items-center justify-between gap-3 border-b pb-2 ${divider}`}
      >
        <h2 className={`min-w-0 break-words ${sectionTitle}`}>
          {module.title}
          <span className={`ml-3 text-sm font-normal tabular-nums ${muted}`}>
            {done}/{module.items.length}
          </span>
        </h2>
        <button
          type="button"
          className={`${quietButton} -mr-3`}
          aria-expanded={editing}
          aria-label={`Edit module ${module.title}`}
          onClick={() => {
            setTitle(module.title);
            setEditing(!editing);
          }}
        >
          {editing ? "Close" : "Edit module"}
        </button>
      </div>

      {editing && (
        <div className="mt-3 space-y-3">
          <form onSubmit={rename} className="flex flex-wrap gap-2">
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() =>
                run(() => courseApi.updateModule(module.id, { move: "up" }))
              }
            >
              Move up
            </button>
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() =>
                run(() => courseApi.updateModule(module.id, { move: "down" }))
              }
            >
              Move down
            </button>
            <ConfirmButton
              label="Redraft unstarted items"
              confirmLabel="Press again to replace them"
              disabled={busy}
              onConfirm={() =>
                run(() => courseApi.regenerateModule(module.id))
              }
            />
            <ConfirmButton
              label="Delete module"
              confirmLabel="Press again to delete"
              disabled={busy}
              onConfirm={() => run(() => courseApi.removeModule(module.id))}
            />
          </div>
        </div>
      )}

      <ul className={`divide-y ${divider}`}>
        {module.items.map((item) => (
          <ItemRow key={item.id} item={item} run={run} busy={busy} />
        ))}
      </ul>

      <form onSubmit={addItem} className="mt-2 flex flex-wrap gap-2">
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
    </section>
  );
}
