import { useState, type FormEvent } from "react";
import languageApi, {
  speak,
  type Language,
  type Message,
} from "../../api/language.api";
import {
  button,
  divider,
  field,
  muted,
  primaryButton,
  text,
} from "../ui/styles";

export default function Conversation({
  courseId,
  language,
}: {
  courseId: string;
  language: Language;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const next: Message[] = [...messages, { role: "user", text: draft.trim() }];
    setBusy(true);
    try {
      const reply = await languageApi.converse(courseId, next);
      setMessages([
        ...next,
        {
          role: "partner",
          text: reply.reply,
          translation: reply.translation,
          correction: reply.correction,
        },
      ]);
      setDraft("");
    } catch (error) {
      // The typed line stays so it can be sent again.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className={muted}>
        Chat at your level. Corrections appear under the reply. The conversation
        is not saved.
      </p>

      <ol aria-live="polite" className="space-y-3">
        {messages.map((message, i) => (
          <li
            key={i}
            className={`rounded-lg border p-3 ${divider} ${
              message.role === "user" ? "ml-8" : "mr-8"
            }`}
          >
            <p className={`text-sm font-semibold ${muted}`}>
              {message.role === "user" ? "You" : "Partner"}
            </p>
            <p lang={language.code} className={`break-words text-lg ${text}`}>
              {message.text}
            </p>
            {message.role === "partner" && (
              <>
                {message.translation && (
                  <details>
                    <summary className={`cursor-pointer text-sm ${muted}`}>
                      Meaning
                    </summary>
                    <p className={text}>{message.translation}</p>
                  </details>
                )}
                {message.correction && (
                  <p className={`mt-1 text-sm ${text}`}>
                    <span className="font-semibold">Correction: </span>
                    {message.correction}
                  </p>
                )}
                <button
                  type="button"
                  className={`mt-2 ${button}`}
                  onClick={() => speak(message.text, language.speechLocale)}
                >
                  Listen
                </button>
              </>
            )}
          </li>
        ))}
      </ol>

      <form onSubmit={send} className="flex flex-wrap gap-2">
        <input
          required
          maxLength={1000}
          aria-label="Your message"
          placeholder={`Write in ${language.name}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={`${field} min-w-0 flex-1`}
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          className={primaryButton}
        >
          {busy ? "Waiting..." : "Send"}
        </button>
      </form>
    </div>
  );
}
