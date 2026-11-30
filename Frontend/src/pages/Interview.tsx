import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import interviewApi from "../api/interview.api";
import ConfirmButton from "../components/ui/ConfirmButton";
import {
  divider,
  field,
  link,
  muted,
  pageTitle,
  primaryButton,
  text,
} from "../components/ui/styles";
import ReadAloud from "../components/ReadAloud";
import SpeakAnswer, { type Recorder } from "../components/SpeakAnswer";
import LiveScores from "../components/LiveScores";
import { canDictate } from "../hooks/useDictation";
import { voiceSettings } from "../lib/tts/voices";
import { addPhrase } from "../lib/addPhrase";
import { canSpeak, speaker } from "../lib/tts/speaker";
import type {
  AnswerRecord,
  InterviewQuestion,
} from "../types/interview.types";

// Keeps a pasted answer inside the API's request size limit.
const MAX_ANSWER_LENGTH = 20000;
const QUESTION_VOICE = "interview-question";

export default function Interview() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const initialQuestion = location.state as InterviewQuestion | null;

  const [question, setQuestion] = useState<InterviewQuestion | null>(
    initialQuestion,
  );
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState<"submit" | "end" | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [recording, setRecording] = useState(false);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  // Set by "Done", so the answer goes once the last words have arrived.
  const [sendWhenHeard, setSendWhenHeard] = useState(false);
  const recorder = useRef<Recorder>(null);
  const { handsFree } = useSyncExternalStore(
    voiceSettings.subscribe,
    voiceSettings.get,
  );
  const voiceAvailable = canSpeak() && canDictate();
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!sessionId) return;
    interviewApi
      .getSessionById(sessionId)
      .then(({ session, evaluations }) => {
        setRecords(evaluations ?? []);
        if (session.durationMinutes) {
          setEndsAt(
            new Date(session.createdAt).getTime() +
              session.durationMinutes * 60000,
          );
        }
      })
      .catch(console.error);
  }, [sessionId]);

  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  const secondsLeft = endsAt
    ? Math.max(0, Math.round((endsAt - now) / 1000))
    : null;

  // Used when the user resumes an interview, or the shown question is out of date.
  const loadSession = useCallback(async () => {
    if (!sessionId) return;

    setLoadFailed(false);

    try {
      const { session, question } =
        await interviewApi.getSessionById(sessionId);

      if (session.completed) {
        navigate("/mocks/reports", { replace: true });
      } else if (question) {
        // Never carry a typed answer over to a different question.
        setQuestion((shown) => {
          if (shown && shown.questionNumber !== question.questionNumber) {
            setAnswer("");
          }
          return question;
        });
      } else {
        setLoadFailed(true);
      }
    } catch {
      setLoadFailed(true);
    }
  }, [sessionId, navigate]);

  useEffect(() => {
    if (!initialQuestion) {
      loadSession();
    }
    // Only on first mount: navigation state already holds the first question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hearAnswer = useCallback(
    (phrase: string) =>
      setAnswer((current) => addPhrase(current, phrase, MAX_ANSWER_LENGTH)),
    [],
  );

  const handleSubmit = async () => {
    if (!sessionId || !question || !answer.trim()) return;

    speaker.stop();
    setBusy("submit");

    try {
      const response = await interviewApi.submitAnswer({
        sessionId,
        questionNumber: question.questionNumber,
        answerText: answer,
      });

      setRecords((current) => [
        ...current.filter((r) => r.questionNumber !== question.questionNumber),
        {
          ...response.evaluation,
          ...response.feedback,
          questionNumber: question.questionNumber,
          skillTags: question.skillTags ?? [],
        },
      ]);

      if (response.interviewComplete) {
        toast.success("Interview complete");
        navigate("/mocks/reports", { replace: true });
        return;
      }

      if (response.nextQuestion) {
        setQuestion(response.nextQuestion);
        setAnswer("");
      }
    } catch (error) {
      // The answer stays in the box so it can be sent again.
      const status = (error as { response?: { status?: number } }).response
        ?.status;
      if (status === 409 || status === 400) await loadSession();
    } finally {
      setBusy(null);
    }
  };

  // Voice interview: read the question, then listen for the answer.
  const questionNumber = question?.questionNumber;
  const questionText = question?.questionText;
  useEffect(() => {
    if (!handsFree || !voiceAvailable || !questionText) return;
    // Sound needs a click first, which a reloaded page has not had.
    if (!navigator.userActivation?.hasBeenActive) return;

    let current = true;
    speaker.speak(QUESTION_VOICE, questionText).then((outcome) => {
      // A reading that was cut short means the user is doing something else.
      if (current && outcome !== "stopped") recorder.current?.start();
    });

    return () => {
      current = false;
      speaker.release(QUESTION_VOICE);
    };
  }, [handsFree, voiceAvailable, questionNumber, questionText]);

  useEffect(() => {
    if (!sendWhenHeard || recording) return;
    setSendWhenHeard(false);
    handleSubmit();
    // handleSubmit does nothing when no words were heard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendWhenHeard, recording]);

  const handleFinishInterview = async () => {
    if (!sessionId) return;

    speaker.stop();
    setBusy("end");

    try {
      const { summary } = await interviewApi.endInterview(sessionId);

      if (summary) {
        toast.success("Interview complete");
        navigate("/mocks/reports", { replace: true });
      } else {
        toast("Interview ended. Nothing was answered, so there is no report.");
        navigate("/mocks", { replace: true });
      }
    } catch {
      setBusy(null);
    }
  };

  if (!question) {
    return loadFailed ? (
      <div role="alert" className={`space-y-3 ${text}`}>
        <p>We couldn't load this interview.</p>
        <div className="flex gap-4">
          <button onClick={loadSession} className={link}>
            Try again
          </button>
          <Link to="/mocks" className={link}>
            Back to interviews
          </Link>
        </div>
      </div>
    ) : (
      <p role="status" className={muted}>
        Loading interview...
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className={pageTitle}>Question {question.questionNumber}</h1>
        {secondsLeft !== null && (
          <p role="timer" className={`tabular-nums ${text}`}>
            {secondsLeft
              ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")} left`
              : "Time is up. Submit this answer to finish."}
          </p>
        )}
      </div>

      <div className="space-y-4">
        <p className={`break-words text-xl leading-relaxed ${text}`}>
          {question.questionText}
        </p>
        <ReadAloud
          value={question.questionText}
          owner={QUESTION_VOICE}
          withSettings
        />
        {voiceAvailable && (
          <label className={`flex items-start gap-2 text-sm ${text}`}>
            <input
              type="checkbox"
              className="mt-0.5"
              checked={handsFree}
              onChange={(e) => {
                if (!e.target.checked) {
                  speaker.stop();
                  recorder.current?.stop();
                }
                voiceSettings.set({ handsFree: e.target.checked });
              }}
            />
            Voice interview: read each question, then listen for my answer
          </label>
        )}
      </div>

      <div className={`space-y-4 border-t pt-6 ${divider}`}>
        <label htmlFor="answer" className={`block font-semibold ${text}`}>
          Your answer
        </label>
        <textarea
          id="answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={8}
          maxLength={MAX_ANSWER_LENGTH}
          readOnly={busy !== null}
          className={`${field} w-full`}
        />

        {/* A new question starts a new recording */}
        <SpeakAnswer
          key={question.questionNumber}
          ref={recorder}
          onPhrase={hearAnswer}
          onRecording={setRecording}
          disabled={busy !== null}
        />

        <div className="flex flex-wrap items-center gap-3">
          {handsFree && recording && (
            <button
              type="button"
              onClick={() => {
                setSendWhenHeard(true);
                recorder.current?.stop();
              }}
              className={primaryButton}
            >
              Done, submit my answer
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={busy !== null || recording || !answer.trim()}
            className={primaryButton}
          >
            {busy === "submit" ? "Scoring your answer..." : "Submit answer"}
          </button>
          <ConfirmButton
            label={busy === "end" ? "Ending..." : "End interview"}
            confirmLabel="Press again to end it"
            disabled={busy !== null}
            onConfirm={handleFinishInterview}
          />
        </div>
      </div>

      <LiveScores records={records} />
    </div>
  );
}
