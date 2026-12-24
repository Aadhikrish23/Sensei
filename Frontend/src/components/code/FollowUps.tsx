import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import problemApi, { type FollowUp } from "../../api/problem.api";
import ReadAloud from "../ReadAloud";
import SpeakAnswer from "../SpeakAnswer";
import { addPhrase } from "../../lib/addPhrase";
import { readAnswer, saveAnswer } from "../../utils/saved";
import { button, card, field, muted, text, sectionTitle } from "../ui/styles";

function VoiceAnswer({
  index,
  busy,
  setDrafts,
  setRecording,
}: {
  index: number;
  busy: boolean;
  setDrafts: Dispatch<SetStateAction<Record<number, string>>>;
  setRecording: Dispatch<SetStateAction<number | null>>;
}) {
  const onPhrase = useCallback(
    (phrase: string) =>
      setDrafts((d) => ({
        ...d,
        [index]: addPhrase(d[index] ?? "", phrase, 10000),
      })),
    [index, setDrafts],
  );
  const onRecording = useCallback(
    (on: boolean) =>
      setRecording((current) =>
        on ? index : current === index ? null : current,
      ),
    [index, setRecording],
  );

  return (
    <SpeakAnswer
      onPhrase={onPhrase}
      onRecording={onRecording}
      disabled={busy}
    />
  );
}

// What is being typed is kept in the browser, one entry per question.
const draftId = (attemptId: string, index: number) => `${attemptId}:${index}`;
const savedDrafts = (attemptId: string, items: FollowUp[]) =>
  Object.fromEntries(
    items.map((_, i) => [i, readAnswer(draftId(attemptId, i), i)]),
  );

// The interviewer's questions after a timed submission.
export default function FollowUps({
  attemptId,
  saved,
  onAllAnswered,
}: {
  attemptId: string;
  // On an interview opened again: its questions so far, or null when they were
  // never asked. Then they wait for a press, as asking takes the AI.
  saved?: FollowUp[] | null;
  onAllAnswered?: () => void;
}) {
  const [items, setItems] = useState<FollowUp[] | null>(saved ?? null);
  const [waiting, setWaiting] = useState(saved === null);
  const [failed, setFailed] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, string>>(() =>
    savedDrafts(attemptId, saved ?? []),
  );
  const [busy, setBusy] = useState<number | null>(null);
  // One microphone, so one question records at a time.
  const [recording, setRecording] = useState<number | null>(null);
  const asked = useRef(false);

  const load = useCallback(() => {
    setFailed(false);
    problemApi
      .followUps(attemptId)
      .then((data) => {
        setItems(data.followUps);
        setDrafts(savedDrafts(attemptId, data.followUps));
      })
      .catch(() => setFailed(true));
  }, [attemptId]);

  useEffect(() => {
    if (asked.current || saved !== undefined) return;
    asked.current = true;
    load();
  }, [load, saved]);

  useEffect(() => {
    items?.forEach((item, i) =>
      saveAnswer(
        draftId(attemptId, i),
        i,
        item.score === undefined ? (drafts[i] ?? "") : "",
      ),
    );
  }, [attemptId, items, drafts]);

  const done = !!items?.every((item) => item.score !== undefined);
  useEffect(() => {
    if (done) onAllAnswered?.();
  }, [done, onAllAnswered]);

  const answer = async (event: FormEvent, index: number) => {
    event.preventDefault();
    setBusy(index);
    try {
      const data = await problemApi.answerFollowUp(
        attemptId,
        index,
        drafts[index],
      );
      setItems(data.followUps);
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className={`space-y-4 ${card}`}>
      <h2 className={sectionTitle}>Follow-up questions</h2>

      {failed ? (
        <p role="alert" className={text}>
          The interviewer did not respond.{" "}
          <button className={button} onClick={load}>
            Try again
          </button>
        </p>
      ) : waiting ? (
        <div className="space-y-3">
          <p className={muted}>
            The interviewer has not asked about this code yet.
          </p>
          <button
            type="button"
            className={button}
            onClick={() => {
              setWaiting(false);
              load();
            }}
          >
            Ask me the follow-up questions
          </button>
        </div>
      ) : !items ? (
        <p role="status" className={muted}>
          The interviewer is reading your code...
        </p>
      ) : (
        items.map((item, index) => (
          <form
            key={index}
            onSubmit={(e) => answer(e, index)}
            className="space-y-2 border-t pt-4"
          >
            <label htmlFor={`follow-up-${index}`} className={`block ${text}`}>
              {item.question}
            </label>
            <ReadAloud value={item.question} />
            {item.score === undefined ? (
              <>
                <textarea
                  id={`follow-up-${index}`}
                  required
                  rows={4}
                  maxLength={10000}
                  value={drafts[index] ?? ""}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [index]: e.target.value }))
                  }
                  className={`${field} w-full`}
                />
                <VoiceAnswer
                  index={index}
                  busy={busy !== null || (recording !== null && recording !== index)}
                  setDrafts={setDrafts}
                  setRecording={setRecording}
                />
                <button
                  type="submit"
                  disabled={
                    busy !== null || recording !== null || !drafts[index]?.trim()
                  }
                  className={button}
                >
                  {busy === index ? "Scoring..." : "Answer"}
                </button>
              </>
            ) : (
              <div className={`space-y-1 ${text}`}>
                <p className={muted}>{item.answer}</p>
                <p className="font-medium tabular-nums">{item.score} / 10</p>
                <ul className="list-disc pl-5 text-sm">
                  {item.feedback?.map((point, i) => <li key={i}>{point}</li>)}
                </ul>
              </div>
            )}
          </form>
        ))
      )}
    </section>
  );
}
