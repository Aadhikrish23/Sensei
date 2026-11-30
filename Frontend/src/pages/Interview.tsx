import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import interviewApi from "../api/interview.api";
import ReadAloud from "../components/ReadAloud";
import SpeakAnswer from "../components/SpeakAnswer";
import { addPhrase } from "../lib/addPhrase";
import { speaker } from "../lib/tts/speaker";
import type { InterviewQuestion } from "../types/interview.types";

// Keeps a pasted answer inside the API's request size limit.
const MAX_ANSWER_LENGTH = 20000;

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
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!sessionId) return;
    interviewApi
      .getSessionById(sessionId)
      .then(({ session }) => {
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
      <div
        role="alert"
        className="space-y-3 text-samurai-text dark:text-ninja-text"
      >
        <p>We couldn't load this interview.</p>
        <div className="flex gap-4">
          <button onClick={loadSession} className="underline">
            Try again
          </button>
          <Link to="/mocks" className="underline">
            Back to interviews
          </Link>
        </div>
      </div>
    ) : (
      <p role="status" className="text-samurai-text dark:text-ninja-text">
        Loading interview...
      </p>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* HEADER */}

      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h1 className="text-3xl font-bold text-samurai-text dark:text-ninja-text">
          Sensei AI Interview
        </h1>

        <span
          className="
        text-sm
        px-3 py-1
        rounded-md
        bg-blue-600
        text-white
        "
        >
          Question {question.questionNumber}
        </span>
      </div>

      {secondsLeft !== null && (
        <p
          role="timer"
          className="tabular-nums text-samurai-text dark:text-ninja-text"
        >
          {secondsLeft
            ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")} left`
            : "Time is up. Submit this answer to finish."}
        </p>
      )}

      {/* QUESTION CARD */}

      <div
        className="
      p-6
      rounded-xl
      border
      border-samurai-border
      dark:border-ninja-border
      bg-white
      dark:bg-[#1e1e26]
      shadow
      "
      >
        <h2 className="text-lg font-semibold mb-3 text-samurai-text dark:text-white">
          Interview Question
        </h2>

        <p className="text-lg break-words text-samurai-text dark:text-gray-200 leading-relaxed">
          {question.questionText}
        </p>

        <div className="mt-4">
          <ReadAloud value={question.questionText} withSettings />
        </div>
      </div>

      {/* ANSWER SECTION */}

      <div
        className="
        p-6
        rounded-xl
        border
        border-samurai-border
        dark:border-ninja-border
        bg-white
        dark:bg-[#1e1e26]
        space-y-4
        "
      >
        <label
          htmlFor="answer"
          className="block font-semibold text-samurai-text dark:text-white"
        >
          Your Answer
        </label>

        <textarea
          id="answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={8}
          maxLength={MAX_ANSWER_LENGTH}
          readOnly={busy !== null}
          className="
          w-full
          p-4
          rounded-lg
          border
          border-samurai-border
          dark:border-ninja-border
          bg-white
          dark:bg-[#111116]
          text-samurai-text
          dark:text-white
          focus:outline-none
          focus:ring-2
          focus:ring-samurai-primary
          "
          placeholder="Explain your answer clearly..."
        />

        {/* A new question starts a new recording */}
        <SpeakAnswer
          key={question.questionNumber}
          onPhrase={hearAnswer}
          onRecording={setRecording}
          disabled={busy !== null}
        />

        {/* ACTION BUTTONS */}

        <div className="flex flex-wrap gap-4">
          <button
            onClick={handleSubmit}
            disabled={busy !== null || recording || !answer.trim()}
            className="
            px-6 py-2
            rounded-lg
            bg-blue-600
            hover:bg-blue-700
            text-white
            transition
            disabled:opacity-50
            disabled:cursor-not-allowed
            "
          >
            {busy === "submit" ? (
              <span className="animate-pulse">
                Sensei is analyzing your answer...
              </span>
            ) : (
              "Submit Answer"
            )}
          </button>

          <button
            onClick={handleFinishInterview}
            disabled={busy !== null}
            className="
            px-6 py-2
            rounded-lg
            bg-red-600
            hover:bg-red-700
            text-white
            transition
            disabled:opacity-50
            disabled:cursor-not-allowed
            "
          >
            {busy === "end" ? "Ending..." : "End Interview"}
          </button>
        </div>
      </div>
    </div>
  );
}
