import { useCallback, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import languageApi, {
  speak,
  type Flashcard,
  type Grade,
  type Language,
} from "../../api/language.api";
import ConfirmButton from "../ui/ConfirmButton";
import Skeleton from "../ui/Skeleton";
import Summary from "../ui/Summary";
import {
  button,
  divider,
  field,
  muted,
  primaryButton,
  text,
} from "../ui/styles";

const GRADES: { value: Grade; label: string }[] = [
  { value: "again", label: "Again" },
  { value: "hard", label: "Hard" },
  { value: "good", label: "Good" },
  { value: "easy", label: "Easy" },
];

const EMPTY = { front: "", back: "", reading: "" };

export default function Flashcards({
  courseId,
  language,
}: {
  courseId: string;
  language: Language;
}) {
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  // The cards waiting in this sitting, oldest due first.
  const [queue, setQueue] = useState<Flashcard[]>([]);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState(language.cardKinds[0].id);
  const [topic, setTopic] = useState("");
  const [draft, setDraft] = useState(EMPTY);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      languageApi.cards(courseId).then((data) => {
        const now = Date.now();
        setCards(data.cards);
        setQueue(
          data.cards.filter((c) => new Date(c.dueAt).getTime() <= now),
        );
      }),
    [courseId],
  );

  useEffect(() => {
    load().catch(() => setFailed(true));
  }, [load]);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  const card = queue[0];

  const grade = (value: Grade) =>
    run(async () => {
      await languageApi.review(card.id, value);
      setShown(false);
      setQueue((rest) => rest.slice(1));
      // Refresh the counts without interrupting the sitting.
      if (queue.length === 1) await load();
    });

  const generate = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const { added } = await languageApi.generateCards(courseId, kind, topic);
      toast.success(
        added ? `Added ${added} cards` : "You already have those cards",
      );
      setTopic("");
      await load();
    });
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      await languageApi.addCard(courseId, { kind, ...draft });
      setDraft(EMPTY);
      await load();
    });
  };

  if (!cards) {
    return failed ? (
      <div role="alert" className="space-y-3">
        <p className={text}>Your cards didn't load.</p>
        <button
          type="button"
          className={button}
          onClick={() => {
            setFailed(false);
            load().catch(() => setFailed(true));
          }}
        >
          Try again
        </button>
      </div>
    ) : (
      <Skeleton label="Loading cards..." />
    );
  }

  return (
    <div className="space-y-6">
      {card ? (
        <div className={`mx-auto max-w-xl space-y-4 rounded-lg border bg-surface p-6 text-center ${divider}`}>
          <p className={`text-sm tabular-nums ${muted}`}>
            {queue.length} to review
          </p>
          <p lang={language.code} className={`break-words text-4xl ${text}`}>
            {card.front}
          </p>
          <button
            type="button"
            className={button}
            onClick={() => speak(card.front, language.speechLocale)}
          >
            Listen
          </button>

          {shown ? (
            <>
              {card.reading && (
                <p lang={language.code} className={muted}>
                  {card.reading}
                </p>
              )}
              <p className={`break-words text-xl ${text}`}>{card.back}</p>
              <div
                role="group"
                aria-label="How well did you recall it?"
                className="flex flex-wrap justify-center gap-2"
              >
                {GRADES.map((g) => (
                  <button
                    key={g.value}
                    disabled={busy}
                    className={button}
                    onClick={() => grade(g.value)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div>
              <button className={primaryButton} onClick={() => setShown(true)}>
                Show answer
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className={text}>
          {cards.length
            ? "Nothing is due right now."
            : "No cards yet. Make some below."}
        </p>
      )}

      <form onSubmit={generate} className="flex flex-wrap items-end gap-3">
        <label className={`text-sm ${text}`}>
          <span className="mb-1 block">Kind</span>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className={field}
          >
            {language.cardKinds.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className={`min-w-40 flex-1 text-sm ${text}`}>
          <span className="mb-1 block">Topic</span>
          <input
            required
            maxLength={120}
            value={topic}
            placeholder="Food, travel, numbers..."
            onChange={(e) => setTopic(e.target.value)}
            className={`${field} w-full`}
          />
        </label>
        <button type="submit" disabled={busy} className={button}>
          {busy ? "Working..." : "Make 10 cards"}
        </button>
      </form>

      <details>
        <Summary>All cards ({cards.length}) and adding your own</Summary>

        <form onSubmit={add} className="mt-3 flex flex-wrap gap-2">
          <input
            required
            maxLength={300}
            aria-label={language.name}
            placeholder={language.name}
            value={draft.front}
            onChange={(e) => setDraft({ ...draft, front: e.target.value })}
            className={`${field} w-full sm:w-auto`}
          />
          <input
            maxLength={300}
            aria-label={language.readingLabel}
            placeholder={language.readingLabel}
            value={draft.reading}
            onChange={(e) => setDraft({ ...draft, reading: e.target.value })}
            className={`${field} w-full sm:w-auto`}
          />
          <input
            required
            maxLength={300}
            aria-label="Meaning"
            placeholder="Meaning"
            value={draft.back}
            onChange={(e) => setDraft({ ...draft, back: e.target.value })}
            className={`${field} w-full sm:w-auto`}
          />
          <button type="submit" disabled={busy} className={button}>
            Add card
          </button>
        </form>

        <ul className={`mt-3 divide-y border-t ${divider}`}>
          {cards.map((c) => (
            <li
              key={c.id}
              className={`flex flex-wrap items-center justify-between gap-2 py-2 ${divider}`}
            >
              <span className={`min-w-0 break-words ${text}`}>
                <span lang={language.code}>{c.front}</span>: {c.back}
                <span className={`ml-2 text-sm ${muted}`}>
                  {c.intervalDays
                    ? `every ${c.intervalDays} ${c.intervalDays === 1 ? "day" : "days"}`
                    : "new"}
                </span>
              </span>
              <ConfirmButton
                quiet
                context={c.front}
                label="Delete"
                confirmLabel="Press again to delete"
                disabled={busy}
                onConfirm={() =>
                  run(async () => {
                    await languageApi.removeCard(c.id);
                    await load();
                  })
                }
              />
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
