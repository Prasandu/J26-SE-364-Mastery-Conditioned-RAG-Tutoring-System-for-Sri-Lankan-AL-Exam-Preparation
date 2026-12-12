import { SpeakButton } from "../voice/SpeakButton";
import { Whiteboard } from "../whiteboard/Whiteboard";
import { FormattedText } from "./FormattedText";
import type { ChatMessage, Language } from "../../types/tutor";

export function ChatMessageItem({
  message,
  language,
}: {
  message: ChatMessage;
  language: Language;
}) {
  const isUser = message.role === "user";

  return (
    <div className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && <span aria-hidden="true" className="glass-ball mb-1 size-7 shrink-0" />}
      <div
        className={`max-w-[85%] rounded-3xl px-4 py-3 shadow-sm sm:max-w-[75%] ${
          isUser
            ? "rounded-br-md bg-linear-to-b from-brand-500 to-brand-700 text-white shadow-brand-600/25"
            : "rounded-bl-md border border-slate-200/80 bg-white text-slate-900"
        }`}
      >
        <p className="whitespace-pre-wrap">
          <FormattedText text={message.text} />
        </p>

        {!isUser && message.whiteboard && message.whiteboard.status !== "rejected" ? (
          <div className="mt-3">
            <Whiteboard result={message.whiteboard} language={language} />
          </div>
        ) : null}

        {!isUser && message.whiteboard?.status === "rejected" ? (
          <p className="mt-2 text-xs text-slate-500" role="note">
            {language === "si"
              ? "මෙම පිළිතුර සඳහා පුවරුව පරීක්ෂා කළ නොහැකි විය; පෙළ පිළිතුර පමණක් පෙන්වයි."
              : "The whiteboard for this answer could not be verified, so only the text answer is shown."}
          </p>
        ) : null}

        {!isUser && (
          <div className="mt-2">
            <SpeakButton text={message.text} language={language} />
          </div>
        )}

        {!isUser && message.grounded === false && (
          <p className="mt-2 w-fit rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-800">
            Not found in the textbook — this answer may be incomplete.
          </p>
        )}

        {!isUser && message.citations && message.citations.length > 0 && (
          <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-500">
            <p className="font-semibold">Sources:</p>
            <ul className="list-disc list-inside">
              {message.citations.map((c, i) => (
                <li key={i}>
                  {c.document_title}
                  {c.unit && `, Unit ${c.unit}`}
                  {c.page_number && `, page ${c.page_number}`}
                  {c.section && ` — ${c.section}`}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
