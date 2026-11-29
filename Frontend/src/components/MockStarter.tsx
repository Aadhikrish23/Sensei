import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import mockApi, { type Difficulty, type Round } from "../api/mock.api";
import problemApi from "../api/problem.api";
import frontendApi from "../api/frontendRound.api";
import { field, muted, primaryButton, text } from "./ui/styles";

type Choice = Exclude<Round, "TOPIC"> | "CODING" | "REACT";

const ROUNDS: { value: Choice; label: string }[] = [
  { value: "CODING", label: "DSA coding" },
  { value: "REACT", label: "React coding" },
  { value: "SYSTEM_DESIGN", label: "System design" },
  { value: "FRONTEND", label: "Frontend concepts" },
  { value: "BEHAVIORAL", label: "Behavioral" },
];

// A general mock: no resume or job description needed.
export default function MockStarter() {
  const navigate = useNavigate();
  const [round, setRound] = useState<Choice>("CODING");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [duration, setDuration] = useState(15);
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);

  const coding = round === "CODING" || round === "REACT";

  // A coding round is a timed problem, preferring one not solved yet.
  const startCoding = async () => {
    const react = round === "REACT";
    const problems = await (react ? frontendApi.list() : problemApi.list());
    const matching = problems.filter((p) => p.difficulty === difficulty);
    const unsolved = matching.filter((p) => !p.solved);
    const pool = unsolved.length ? unsolved : matching;
    if (!pool.length) {
      toast.error("There is no task at that difficulty yet");
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    navigate(`/${react ? "frontend" : "coding"}/${pick.id}`, {
      state: { mode: "INTERVIEW" },
    });
  };

  const start = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (round === "CODING" || round === "REACT") {
        await startCoding();
      } else {
        const session = await mockApi.start({
          round,
          difficulty,
          durationMinutes: duration,
          company: company.trim() || undefined,
        });
        navigate(`/interview/${session.sessionId}`, { state: session });
      }
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={start} className="space-y-4">
      <h2 className={`text-xl font-semibold ${text}`}>General mock interview</h2>

      <div className="flex flex-wrap items-end gap-4">
        <label className={`block text-sm ${text}`}>
          <span className="mb-1 block">Round</span>
          <select
            value={round}
            onChange={(e) => setRound(e.target.value as Choice)}
            className={field}
          >
            {ROUNDS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        <label className={`block text-sm ${text}`}>
          <span className="mb-1 block">Difficulty</span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            className={field}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>

        {!coding && (
          <>
            <label className={`block text-sm ${text}`}>
              <span className="mb-1 block">Duration</span>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className={field}
              >
                {[10, 15, 30].map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
            </label>
            <label className={`block text-sm ${text}`}>
              <span className="mb-1 block">Company style (optional)</span>
              <input
                value={company}
                maxLength={60}
                onChange={(e) => setCompany(e.target.value)}
                className={field}
              />
            </label>
          </>
        )}

        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Starting..." : "Start mock"}
        </button>
      </div>

      <p className={`text-sm ${muted}`}>
        {round === "REACT"
          ? "One timed component, reviewed for correctness, structure and accessibility."
          : coding
            ? "One timed problem with follow-up questions."
          : "Spoken-style questions that adapt to your answers."}{" "}
        To test yourself on a course, use Test me on its page.
      </p>
    </form>
  );
}
