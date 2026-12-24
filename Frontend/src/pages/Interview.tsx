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
import Skeleton from "../components/ui/Skeleton";
import PageHeader, { screenWidth } from "../components/PageHeader";
import {
  buttonLink,
  link,
  muted,
  primaryButton,
  text,
} from "../components/ui/styles";
import { clearAnswer, readAnswer, saveAnswer } from "../utils/saved";
import { interviewName } from "../utils/interviewName";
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

  // The question handed over by the last screen stays in history, so after a
  // reload it may be old. It only stands in until the server has answered.
  const [question, setQuestion] = useState<InterviewQuestion | null>(
    initialQuestion,
  );
  const [confirmed, setConfirmed] = useState(false);
  // The furthest question reached by answering here.
  const reached = useRef(0);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState<"submit" | "end" | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [recording, setRecording] = useState(false);
  // Null until fetched, so a resumed interview never looks unanswered.
  const [records, setRecords] = useState<AnswerRecord[] | null>(null);
  const [recordsFailed, setRecordsFailed] = useState(false);
  // Only the newest request for them counts.
  const summaryRequest = useRef(0);
  // Said once an answer has been scored.
  const [announcement, setAnnouncement] = useState("");
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const justSubmitted = useRef(false);
  const [name, setName] = useState("Interview");
  // Set by "Done", so the answer goes once the last words have arrived.
  const [sendWhenHeard, setSendWhenHeard] = useState(false);
  const recorder = useRef<Recorder>(null);
  // The recorder lost something, so what is in the box may be cut short.
  const recorderFailed = useRef(false);
  const noteProblem = useCallback((failed: boolean) => {
    recorderFailed.current = failed;
  }, []);
  const { handsFree, hideScores } = useSyncExternalStore(
    voiceSettings.subscribe,
    voiceSettings.get,
  );
  const voiceAvailable = canSpeak() && canDictate();
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);

  // The scores so far, the round's name and when its time runs out.
  const loadSummary = useCallback(() => {
    if (!sessionId) return;
    const request = ++summaryRequest.current;
    interviewApi
      .getSessionById(sessionId)
      .then(({ session, evaluations }) => {
        if (request !== summaryRequest.current) return;
        setRecords(evaluations ?? []);
        if (session.roleCategory) {
          setName(interviewName(session.roleCategory));
        }
        if (session.durationMinutes) {
          setEndsAt(
            new Date(session.createdAt).getTime() +
              session.durationMinutes * 60000,
          );
        }
      })
      .catch(() => {
        if (request === summaryRequest.current) setRecordsFailed(true);
      });
  }, [sessionId]);

  useEffect(loadSummary, [loadSummary]);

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
        // A late reply must not undo an answer given meanwhile.
        if (question.questionNumber < reached.current) return;
        // Never carry a typed answer over to a different question.
        setQuestion((shown) => {
          if (shown && shown.questionNumber !== question.questionNumber) {
            setAnswer("");
          }
          return question;
        });
        setConfirmed(true);
      } else {
        setLoadFailed(true);
      }
    } catch {
      setLoadFailed(true);
      // Whatever is on screen is all there is.
      setConfirmed(true);
    }
  }, [sessionId, navigate]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const hearAnswer = useCallback(
    (phrase: string) =>
      setAnswer((current) => addPhrase(current, phrase, MAX_ANSWER_LENGTH)),
    [],
  );

  const questionNumber = question?.questionNumber;

  // A refresh keeps what was typed for this question.
  useEffect(() => {
    if (!sessionId || !questionNumber) return;
    const saved = readAnswer(sessionId, questionNumber);
    if (saved) setAnswer((current) => current || saved);
  }, [sessionId, questionNumber]);
  useEffect(() => {
    if (sessionId && questionNumber && answer) saveAnswer(sessionId, questionNumber, answer);
    // Only when the words change: on a new question they still belong to the last one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer]);

  const handleSubmit = async () => {
    if (busy || !sessionId || !question || !answer.trim()) return;

    speaker.stop();
    setBusy("submit");

    try {
      const response = await interviewApi.submitAnswer({
        sessionId,
        questionNumber: question.questionNumber,
        answerText: answer,
      });
      clearAnswer(sessionId);

      if (records) {
        const scored = {
          ...response.evaluation,
          ...response.feedback,
          questionNumber: question.questionNumber,
          skillTags: question.skillTags ?? [],
        };
        setRecords([
          ...records.filter(
            (r) => r.questionNumber !== question.questionNumber,
          ),
          scored,
        ]);
      } else {
        // The earlier scores never arrived, so fetch them all, this one too.
        setRecordsFailed(false);
        loadSummary();
      }

      if (response.interviewComplete) {
        toast.success("Interview complete");
        navigate("/mocks/reports", { replace: true });
        return;
      }

      if (response.nextQuestion) {
        reached.current = response.nextQuestion.questionNumber;
        setConfirmed(true);
        justSubmitted.current = true;
        setAnnouncement(
          `Answer ${question.questionNumber} scored. Question ${response.nextQuestion.questionNumber}.`,
        );
        setQuestion(response.nextQuestion);
        setAnswer("");
      }
    } catch (error) {
      // The answer stays in the box so it can be sent again.
      const status = (error as { response?: { status?: number } }).response
        ?.status;
      if (status === 409 || status === 400) {
        // The server has moved on: take its question and its scores.
        setRecordsFailed(false);
        loadSummary();
        await loadSession();
      }
    } finally {
      setBusy(null);
    }
  };

  // Voice interview: read the question, then listen for the answer.
  const questionText = question?.questionText;

  // After a submit, take the reader to the new question.
  useEffect(() => {
    if (!justSubmitted.current) return;
    justSubmitted.current = false;
    questionHeading.current?.focus({ preventScroll: true });
    questionHeading.current?.scrollIntoView({ block: "nearest" });
  }, [questionNumber]);
  useEffect(() => {
    // Not before the server has said which question this is, or an old one
    // could be read and then the right one.
    if (!confirmed || !handsFree || !voiceAvailable || !questionText) return;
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
  }, [confirmed, handsFree, voiceAvailable, questionNumber, questionText]);

  useEffect(() => {
    if (!sendWhenHeard || recording) return;
    setSendWhenHeard(false);
    // With a problem showing, the answer waits to be checked and sent by hand.
    if (!recorderFailed.current) handleSubmit();
    // handleSubmit does nothing when no words were heard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendWhenHeard, recording]);

  const handleFinishInterview = async () => {
    if (!sessionId) return;

    speaker.stop();
    // Ending must not also send what was being said.
    setSendWhenHeard(false);
    setBusy("end");

    try {
      const { summary } = await interviewApi.endInterview(sessionId);
      clearAnswer(sessionId);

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

  const timeUp = secondsLeft === 0;
  // One place to submit from: while a voice interview is listening, "Done"
  // stops the recording first.
  const listeningHandsFree = handsFree && recording;
  const finishSpeaking = () => {
    setSendWhenHeard(true);
    recorder.current?.stop();
  };
  const lastScored = records?.at(-1)?.questionNumber;
  const retryScores = () => {
    setRecordsFailed(false);
    loadSummary();
  };

  if (!question) {
    return (
      <>
        <PageHeader title={name} />
        <div className={`py-4 md:py-7 ${screenWidth}`}>
          {loadFailed ? (
            <div role="alert" className="space-y-3 rounded-xl border p-5">
              <p className={text}>We couldn't load this interview.</p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => {
                    retryScores();
                    loadSession();
                  }}
                  className={primaryButton}
                >
                  Try again
                </button>
                <Link to="/mocks" className={buttonLink}>
                  Back to interviews
                </Link>
              </div>
            </div>
          ) : (
            <Skeleton label="Loading interview..." lines={5} />
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={
          <>
            {name}{" "}
            <span className={`font-normal ${muted}`}>
              / question {question.questionNumber}
            </span>
          </>
        }
      >
        <div className="ml-auto flex flex-wrap items-center justify-end gap-4">
          {secondsLeft !== null && (
            <p role="timer" className={`tabular-nums ${text}`}>
              {timeUp
                ? "Time is up"
                : `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")} left`}
            </p>
          )}
          <ConfirmButton
            label={busy === "end" ? "Ending..." : "End interview"}
            confirmLabel={
              answer.trim()
                ? "Press again. Your typed answer is not saved"
                : "Press again to end it"
            }
            disabled={busy !== null}
            onConfirm={handleFinishInterview}
          />
        </div>
      </PageHeader>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {/* A container, so the link to the feedback knows when it is out of view. */}
      <div
        className={`flex flex-wrap items-start gap-7 py-4 [container-type:inline-size] md:py-7 ${screenWidth}`}
      >
        <div className="flex min-w-0 flex-[3_1_480px] flex-col gap-5">
          <div className="space-y-3.5">
            <h2
              ref={questionHeading}
              tabIndex={-1}
              className={`scroll-mt-20 break-words text-xl font-medium leading-[1.4] tracking-tight sm:text-2xl ${text}`}
            >
              {question.questionText}
            </h2>
            {/* The scores are beside the question from 808px; below it, under that. */}
            {lastScored !== undefined && !hideScores && (
              <a
                href="#answer-feedback"
                onClick={(event) => {
                  // No new history entry: just go there.
                  event.preventDefault();
                  const feedback = document.getElementById("answer-feedback");
                  feedback?.scrollIntoView();
                  feedback?.focus({ preventScroll: true });
                }}
                className={`${link} inline-flex min-h-11 items-center [@container(min-width:808px)]:hidden`}
              >
                See feedback on answer {lastScored}
              </a>
            )}
            <ReadAloud
              value={question.questionText}
              owner={QUESTION_VOICE}
              withSettings
            >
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
                  Voice interview: read each question, then listen
                </label>
              )}
            </ReadAloud>
          </div>

          <div>
            {/* One box: the answer here, its controls in the foot below. */}
            {/* The notice is inside it, just above the button it talks about. */}
            <div className="rounded-t-xl border border-b-0 border-control bg-surface">
              <label htmlFor="answer" className={`block px-4 pt-3 ${muted}`}>
                Your answer
              </label>
              <textarea
                id="answer"
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  if (!e.target.value && sessionId) clearAnswer(sessionId);
                }}
                rows={10}
                maxLength={MAX_ANSWER_LENGTH}
                readOnly={busy !== null}
                className={`block w-full resize-y bg-transparent px-4 pb-4 pt-2 text-base leading-[1.65] lg:text-[15px] ${text} focus-visible:!-outline-offset-2`}
              />
              {timeUp && (
                // Padded rather than spaced by a margin, which would escape the
                // box and leave a gap before its foot.
                <div className="px-3 pb-3">
                  <p
                    role="alert"
                    className={`rounded-lg border border-control p-3 ${text}`}
                  >
                    {answer.trim()
                      ? "Time is up. Submit this answer to finish."
                      : "Time is up. Type an answer and submit, or end the interview."}
                  </p>
                </div>
              )}
            </div>

            {/* A new question starts a new recording */}
            <SpeakAnswer
              key={question.questionNumber}
              ref={recorder}
              onPhrase={hearAnswer}
              onRecording={setRecording}
              onProblem={noteProblem}
              disabled={busy !== null}
              listening={
                handsFree
                  ? "Listening. Press Done when you have finished."
                  : undefined
              }
              actions={
                // One button, so focus stays put when its job changes.
                <button
                  type="button"
                  onClick={listeningHandsFree ? finishSpeaking : handleSubmit}
                  disabled={
                    !listeningHandsFree &&
                    (busy !== null || recording || !answer.trim())
                  }
                  className={primaryButton}
                >
                  {listeningHandsFree
                    ? "Done, submit my answer"
                    : busy === "submit"
                      ? "Scoring your answer..."
                      : "Submit answer"}
                </button>
              }
            />
          </div>
        </div>

        <LiveScores
          records={records}
          failed={recordsFailed}
          onRetry={retryScores}
        />
      </div>
    </>
  );
}
