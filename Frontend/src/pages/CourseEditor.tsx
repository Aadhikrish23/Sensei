import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronUp, GripVertical, X } from "lucide-react";
import courseApi, { type Course, type CourseModule, type Item } from "../api/course.api";
import ContentEditor from "../components/course/ContentEditor";
import { FieldError } from "../components/AuthShell";
import PageHeader, { pageBody } from "../components/PageHeader";
import ConfirmButton from "../components/ui/ConfirmButton";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import { download, fileName } from "../lib/curriculumFile";
import {
  button,
  buttonLink,
  field,
  iconButton,
  muted,
  primaryButton,
  quietButton,
  sectionTitle,
} from "../components/ui/styles";

const KIND: Record<string, { label: string; color: string }> = {
  lesson: { label: "LESSON", color: "text-[#9ecbff]" },
  quiz: { label: "QUIZ", color: "text-[#f5c27a]" },
  problem: { label: "PROBLEM", color: "text-[#8fe3c0]" },
  learn: { label: "RESOURCE", color: "text-muted" },
  practice: { label: "PRACTICE", color: "text-fg" },
  checkpoint: { label: "CHECKPOINT", color: "text-accent" },
};

type Adding = "problem" | "resource" | "practice";
type Writing = { kind: "lesson" | "quiz"; itemId?: string };

const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

// One item of the open group: its kind, its title and link written in place,
// and what can be done with it.
function ItemRow({
  item,
  index,
  count,
  busy,
  run,
  onMove,
  onWrite,
  onDragStart,
  onDrop,
  groups,
  onMoveTo,
}: {
  item: Item;
  groups: { id: string; title: string }[];
  onMoveTo: (moduleId: string) => void;
  onDrop: () => void;
  index: number;
  count: number;
  busy: boolean;
  run: (work: () => Promise<Course | void>) => Promise<void>;
  onMove: (to: number) => void;
  onWrite: () => void;
  onDragStart: (event: DragEvent) => void;
}) {
  const single = item.type === "lesson" || item.type === "quiz" || item.type === "checkpoint";
  const [title, setTitle] = useState(item.title);
  const [url, setUrl] = useState(item.resourceUrl ?? "");
  const kind = KIND[item.type] ?? KIND.learn;
  const written = item.type === "lesson" || item.type === "quiz";
  const linked = item.type === "problem" || item.type === "learn" || item.type === "practice";

  const saveTitle = () => {
    if (title.trim() && title.trim() !== item.title) run(() => courseApi.updateItem(item.id, { title: title.trim() }));
  };
  const saveUrl = () => {
    if (url.trim() !== (item.resourceUrl ?? "")) run(() => courseApi.updateItem(item.id, { resourceUrl: url.trim() }));
  };

  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2.5 last:border-b-0 sm:px-4"
    >
      <GripVertical size={16} aria-hidden="true" className="shrink-0 cursor-grab text-control" />
      <span className={`w-[92px] shrink-0 font-mono text-xs font-medium ${kind.color}`}>{kind.label}</span>
      {linked ? (
        <div className="flex min-w-0 flex-[1_1_300px] flex-wrap gap-2">
          <div className="min-w-0 flex-[2_1_200px]">
            <label className="block">
              <span className="sr-only">Title</span>
              <input
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={saveTitle}
                aria-invalid={!title.trim()}
                aria-describedby={title.trim() ? undefined : `title-error-${item.id}`}
                className={`${field} w-full`}
              />
            </label>
            <FieldError
              id={`title-error-${item.id}`}
              message={title.trim() ? "" : `An item needs a title. It is still called "${item.title}".`}
            />
          </div>
          <label className="min-w-0 flex-[1_1_140px]">
            <span className="sr-only">Link for {item.title}</span>
            <input
              value={url}
              placeholder="https://..."
              onChange={(e) => setUrl(e.target.value)}
              onBlur={saveUrl}
              className={`${field} w-full`}
            />
          </label>
        </div>
      ) : (
        <span className="min-w-0 flex-[1_1_120px] [overflow-wrap:anywhere]">
          {item.type === "checkpoint" ? "15-minute mock on this group" : item.title}
        </span>
      )}
      <div className="ml-auto flex shrink-0 items-center whitespace-nowrap">
        {!single && groups.length > 0 && (
          <label className="mr-1">
            <span className="sr-only">Move {item.title} to another group</span>
            <select
              value=""
              disabled={busy}
              onChange={(e) => e.target.value && onMoveTo(e.target.value)}
              className={`${field} max-w-[132px] !py-1 text-sm`}
            >
              <option value="">Move to...</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {written && (
          <button type="button" className={quietButton} disabled={busy} onClick={onWrite}>
            {item.type === "lesson" ? "Edit text" : "Edit questions"}
            <span className="sr-only">: {item.title}</span>
          </button>
        )}
        <button
          type="button"
          className={iconButton}
          aria-label={`Move ${item.title} up`}
          disabled={busy || index === 0}
          onClick={() => onMove(index - 1)}
        >
          <ChevronUp size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label={`Move ${item.title} down`}
          disabled={busy || index === count - 1}
          onClick={() => onMove(index + 1)}
        >
          <ChevronDown size={18} aria-hidden="true" />
        </button>
        <ConfirmButton
          quiet
          label="Remove"
          confirmLabel="Press again"
          context={item.title}
          disabled={busy}
          onConfirm={() => run(() => courseApi.removeItem(item.id))}
        />
      </div>
    </li>
  );
}

// The course written on its page: groups in order, each group's items, the
// lesson and quiz text, and which groups come first.
export default function CourseEditor() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [writing, setWriting] = useState<Writing | null>(null);
  const [adding, setAdding] = useState<Adding | null>(null);
  const [newItem, setNewItem] = useState({ title: "", url: "" });
  const [newGroup, setNewGroup] = useState("");
  const [groupTitle, setGroupTitle] = useState("");
  const [about, setAbout] = useState("");
  const [dragging, setDragging] = useState<{ kind: "group" | "item"; id: string } | null>(null);

  useEffect(() => {
    courseApi
      .get(courseId)
      .then((loaded) => {
        setCourse(loaded);
        setSelected((s) => s ?? loaded.modules[0]?.id ?? null);
      })
      .catch(() => setFailed(true));
  }, [courseId, attempt]);

  const group = course?.modules.find((m) => m.id === selected) ?? course?.modules[0];

  useEffect(() => {
    setGroupTitle(group?.title ?? "");
    setAbout(group?.about ?? "");
  }, [group?.id, group?.title, group?.about]);

  const run = async (work: () => Promise<Course | void>) => {
    setBusy(true);
    try {
      const updated = await work();
      if (updated) setCourse(updated);
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  const back = { to: `/courses/${courseId}`, label: course?.name ?? "Course" };

  if (!course) {
    return (
      <>
        <PageHeader title="Edit course" back={back} />
        <div className={pageBody}>
          <div className="rounded-xl border p-5">
            {failed ? (
              <LoadError
                message="We couldn't load this course."
                retry={() => {
                  setFailed(false);
                  setAttempt((n) => n + 1);
                }}
              />
            ) : (
              <Skeleton label="Loading course" lines={6} />
            )}
          </div>
        </div>
      </>
    );
  }

  // A ready-made course is only edited as the learner's own copy.
  if (course.curriculum) {
    return (
      <>
        <PageHeader title="Edit course" back={back} />
        <div className={pageBody}>
          <section className="flex max-w-2xl flex-col gap-3 rounded-xl border bg-surface p-5 sm:p-6">
            <h2 className={sectionTitle}>Make this course your own to change it</h2>
            <p className={muted}>
              {course.name} is a ready-made course. Your own copy keeps all your progress and can be changed in any
              way, but it stops getting Sensei&apos;s new lessons. This cannot be undone.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <ConfirmButton
                label="Make it my own"
                confirmLabel="Press again: stop updates and make my copy"
                disabled={busy}
                onConfirm={() => run(() => courseApi.makeOwn(courseId))}
              />
              <Link to={`/courses/${courseId}`} className={buttonLink}>
                Keep the ready-made course
              </Link>
            </div>
          </section>
        </div>
      </>
    );
  }

  const modules = course.modules;
  const items = group?.items ?? [];

  const orderGroups = (from: number, to: number) =>
    run(() => courseApi.orderGroups(courseId, moved(modules, from, to).map((m) => m.id)));
  const orderItems = (from: number, to: number) =>
    group && run(() => courseApi.orderItems(group.id, moved(items, from, to).map((i) => i.id)));

  // An item moved to another group goes last there, with its progress.
  const moveTo = (itemId: string, target: string) => {
    const to = modules.find((m) => m.id === target);
    if (to) run(() => courseApi.orderItems(to.id, [...to.items.map((i) => i.id), itemId]));
  };

  // A dragged item dropped on another group moves there, last.
  const dropOnGroup = (target: CourseModule, index: number) => {
    if (!dragging) return;
    if (dragging.kind === "group") {
      const from = modules.findIndex((m) => m.id === dragging.id);
      if (from !== index) orderGroups(from, index);
    } else if (target.id !== group?.id) {
      run(() => courseApi.orderItems(target.id, [...target.items.map((i) => i.id), dragging.id]));
    }
    setDragging(null);
  };

  const dropOnItem = (index: number) => {
    if (dragging?.kind !== "item") return;
    const from = items.findIndex((i) => i.id === dragging.id);
    if (from >= 0 && from !== index) orderItems(from, index);
    setDragging(null);
  };

  const addGroup = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const updated = await courseApi.addModule(courseId, newGroup.trim());
      setNewGroup("");
      setSelected(updated.modules.at(-1)?.id ?? null);
      return updated;
    });
  };

  const addLinked = (event: FormEvent) => {
    event.preventDefault();
    if (!group || !adding) return;
    run(async () => {
      const updated = await courseApi.addAnyItem(group.id, {
        type: adding,
        title: newItem.title.trim(),
        url: newItem.url.trim() || undefined,
      });
      setNewItem({ title: "", url: "" });
      setAdding(null);
      return updated;
    });
  };

  const checkpoint = items.find((i) => i.type === "checkpoint");
  const has = (type: string) => items.some((i) => i.type === type);
  const others = modules.filter((m) => m.id !== group?.id);

  const exportJson = () =>
    run(async () => {
      const file = await courseApi.exportFile(courseId);
      download(fileName(file.course.name, "json"), JSON.stringify(file, null, 2), "application/json");
    });

  return (
    <>
      <PageHeader title="Edit" back={back}>
        <button type="button" className={button} disabled={busy} onClick={exportJson}>
          Download
        </button>
        <button type="button" className={primaryButton} onClick={() => navigate(`/courses/${courseId}`)}>
          Done editing
        </button>
      </PageHeader>

      <div className={`${pageBody} md:flex-row md:flex-wrap md:items-start`}>
        {/* On a phone the groups are a menu, so the open group's items come first. */}
        <label className={`flex flex-col gap-1.5 text-sm md:hidden ${muted}`}>
          Group
          <select
            value={group?.id ?? ""}
            onChange={(e) => {
              setSelected(e.target.value);
              setWriting(null);
              setAdding(null);
            }}
            className={field}
          >
            {modules.map((m, i) => (
              <option key={m.id} value={m.id}>
                {i + 1}. {m.title}
              </option>
            ))}
          </select>
        </label>

        <aside aria-labelledby="groups-title" className="order-last flex flex-col overflow-hidden rounded-xl border md:order-none md:w-[300px] md:shrink-0">
          <div className="flex items-baseline justify-between gap-2 border-b px-4 py-3">
            <h2 id="groups-title" className={sectionTitle}>
              {modules.length} {modules.length === 1 ? "group" : "groups"}
            </h2>
            <span className={`text-xs ${muted}`}>Drag to reorder</span>
          </div>
          <ol className="flex flex-col gap-0.5 p-1.5">
            {modules.map((module, index) => {
              const current = module.id === group?.id;
              return (
                <li
                  key={module.id}
                  draggable
                  onDragStart={(e) => {
                    // Firefox starts a drag only when it carries data.
                    e.dataTransfer.setData("text/plain", module.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragging({ kind: "group", id: module.id });
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dropOnGroup(module, index)}
                  className={`flex items-center gap-1 rounded-lg ${current ? "bg-raised outline outline-1 outline-accent" : ""}`}
                >
                  <GripVertical size={16} aria-hidden="true" className="ml-2 shrink-0 cursor-grab text-control" />
                  <button
                    type="button"
                    aria-current={current ? "true" : undefined}
                    onClick={() => {
                      setSelected(module.id);
                      setWriting(null);
                      setAdding(null);
                    }}
                    className={`flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${current ? "font-medium text-fg" : "text-muted hover:text-fg"}`}
                  >
                    <span className="min-w-0 [overflow-wrap:anywhere]">{module.title}</span>
                    <span className="shrink-0 text-xs tabular-nums">{module.items.length}</span>
                  </button>
                  <span className="flex shrink-0">
                    <button
                      type="button"
                      className={iconButton}
                      aria-label={`Move ${module.title} up`}
                      disabled={busy || index === 0}
                      onClick={() => orderGroups(index, index - 1)}
                    >
                      <ChevronUp size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={iconButton}
                      aria-label={`Move ${module.title} down`}
                      disabled={busy || index === modules.length - 1}
                      onClick={() => orderGroups(index, index + 1)}
                    >
                      <ChevronDown size={16} aria-hidden="true" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
          <form onSubmit={addGroup} className="flex gap-2 border-t p-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">New group name</span>
              <input
                required
                maxLength={200}
                placeholder="New group"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
                className={`${field} w-full`}
              />
            </label>
            <button type="submit" className={button} disabled={busy}>
              Add
            </button>
          </form>
        </aside>

        {group ? (
          <section aria-label={group.title} className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
            <div className="flex flex-col gap-3">
              <label className={`flex flex-col gap-1.5 text-sm ${muted}`}>
                Group name
                <input
                  value={groupTitle}
                  maxLength={200}
                  aria-invalid={!groupTitle.trim()}
                  aria-describedby={groupTitle.trim() ? undefined : "group-name-error"}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  onBlur={() =>
                    groupTitle.trim() &&
                    groupTitle.trim() !== group.title &&
                    run(() => courseApi.updateModule(group.id, { title: groupTitle.trim() }))
                  }
                  className={`${field} !text-xl font-semibold`}
                />
                <FieldError
                  id="group-name-error"
                  message={groupTitle.trim() ? "" : `A group needs a name. It is still called "${group.title}".`}
                />
              </label>
              <label className={`flex flex-col gap-1.5 text-sm ${muted}`}>
                What this group covers
                <input
                  value={about}
                  maxLength={1000}
                  onChange={(e) => setAbout(e.target.value)}
                  onBlur={() =>
                    about.trim() !== (group.about ?? "") && run(() => courseApi.updateGroup(group.id, { about: about.trim() }))
                  }
                  className={field}
                />
              </label>
              {others.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span id="first-label" className={`text-sm ${muted}`}>
                    Learn first
                  </span>
                  <ul aria-labelledby="first-label" className="flex flex-wrap items-center gap-2">
                    {group.after.map((id) => {
                      const m = modules.find((x) => x.id === id);
                      if (!m) return null;
                      return (
                        <li key={id} className="flex items-center rounded-lg border border-control bg-raised pl-3 text-sm">
                          <span className="min-w-0 [overflow-wrap:anywhere]">{m.title}</span>
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={`Remove ${m.title} from learn first`}
                            onClick={() =>
                              run(() => courseApi.updateGroup(group.id, { after: group.after.filter((x) => x !== id) }))
                            }
                            className={`${iconButton} !h-9 !w-9`}
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                    <li>
                      <label>
                        <span className="sr-only">Add a group to learn first</span>
                        <select
                          value=""
                          disabled={busy}
                          onChange={(e) =>
                            e.target.value &&
                            run(() => courseApi.updateGroup(group.id, { after: [...group.after, e.target.value] }))
                          }
                          className={`${field} text-sm`}
                        >
                          <option value="">{group.after.length ? "+ Another group" : "None yet: add a group"}</option>
                          {others
                            .filter((m) => !group.after.includes(m.id))
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.title}
                              </option>
                            ))}
                        </select>
                      </label>
                    </li>
                  </ul>
                </div>
              )}
            </div>

            {writing ? (
              <ContentEditor
                key={`${writing.kind}-${writing.itemId ?? "new"}`}
                kind={writing.kind}
                itemId={writing.itemId}
                moduleId={group.id}
                groupTitle={group.title}
                onSaved={(updated) => {
                  setCourse(updated);
                  setWriting(null);
                }}
                onCancel={() => setWriting(null)}
              />
            ) : (
              <>
                {items.length ? (
                  <ul className="overflow-hidden rounded-xl border">
                    {items.map((item, index) => (
                      <ItemRow
                        // A saved change comes back as a fresh row.
                        key={`${item.id}|${item.title}|${item.resourceUrl ?? ""}`}
                        item={item}
                        index={index}
                        count={items.length}
                        busy={busy}
                        run={run}
                        groups={others}
                        onMoveTo={(target) => moveTo(item.id, target)}
                        onMove={(to) => orderItems(index, to)}
                        onWrite={() => setWriting({ kind: item.type as "lesson" | "quiz", itemId: item.id })}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", item.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDragging({ kind: "item", id: item.id });
                        }}
                        onDrop={() => dropOnItem(index)}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className={`rounded-xl border p-4 ${muted}`}>This group is empty. Add something below.</p>
                )}

                {adding ? (
                  <form onSubmit={addLinked} className="flex flex-wrap items-end gap-2 rounded-xl border bg-surface p-3">
                    <label className={`flex min-w-0 flex-[1_1_200px] flex-col gap-1.5 text-sm ${muted}`}>
                      {adding === "problem" ? "Problem" : adding === "resource" ? "Resource" : "Task"}
                      <input
                        required
                        autoFocus
                        maxLength={200}
                        value={newItem.title}
                        onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
                        className={field}
                      />
                    </label>
                    <label className={`flex min-w-0 flex-[1_1_200px] flex-col gap-1.5 text-sm ${muted}`}>
                      Link (optional)
                      <input
                        value={newItem.url}
                        placeholder="https://..."
                        onChange={(e) => setNewItem({ ...newItem, url: e.target.value })}
                        className={field}
                      />
                    </label>
                    <button type="submit" className={primaryButton} disabled={busy}>
                      Add
                    </button>
                    <button type="button" className={button} onClick={() => setAdding(null)}>
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={button} onClick={() => setAdding("problem")}>
                      + Problem
                    </button>
                    <button type="button" className={button} onClick={() => setAdding("resource")}>
                      + Resource
                    </button>
                    <button type="button" className={button} onClick={() => setAdding("practice")}>
                      + Practice task
                    </button>
                    {!has("lesson") && (
                      <button type="button" className={button} onClick={() => setWriting({ kind: "lesson" })}>
                        + Lesson
                      </button>
                    )}
                    {!has("quiz") && (
                      <button type="button" className={button} onClick={() => setWriting({ kind: "quiz" })}>
                        + Quiz
                      </button>
                    )}
                    {!checkpoint && (
                      <button
                        type="button"
                        className={button}
                        disabled={busy}
                        onClick={() => run(() => courseApi.addAnyItem(group.id, { type: "checkpoint" }))}
                      >
                        + Checkpoint mock
                      </button>
                    )}
                    <ConfirmButton
                      quiet
                      className="ml-auto !text-danger"
                      label="Delete group"
                      confirmLabel="Press again to delete this group and its items"
                      disabled={busy}
                      onConfirm={() =>
                        run(async () => {
                          const updated = await courseApi.removeModule(group.id);
                          setSelected(updated.modules[0]?.id ?? null);
                          return updated;
                        })
                      }
                    />
                  </div>
                )}
                <p className={`text-sm ${muted}`}>
                  Changes save as you go. Items you have started or finished keep their progress when moved or renamed.
                  To move an item to another group, drag it onto the group or use its Move to menu.
                </p>
              </>
            )}
          </section>
        ) : (
          <p className={`rounded-xl border p-5 ${muted}`}>Add a first group on the left to start.</p>
        )}
      </div>
    </>
  );
}
