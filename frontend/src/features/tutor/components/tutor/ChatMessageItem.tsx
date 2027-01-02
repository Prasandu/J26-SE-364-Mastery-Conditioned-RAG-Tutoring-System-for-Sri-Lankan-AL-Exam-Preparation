import { Badge, type BadgeTone } from "@/components/Badge";
import { buttonClass } from "@/components/buttonStyle";
import { ChemText } from "@/components/ChemText";
import { Link } from "react-router-dom";

import type { AskResponse, ChatMessage, Language } from "../../types/tutor";
import { SpeakButton } from "../voice/SpeakButton";
import { Whiteboard } from "../whiteboard/Whiteboard";
import { StudentBubble, TutorBubble } from "./bubbles";
import { CitationList } from "./CitationList";
import { FormattedText } from "./FormattedText";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: {
    exact: "✓ Exact answer in the NIE book",
    fromBooks: "From the NIE books",
    closest: "Closest match in the NIE books",
    notInBooks: "Not in the NIE books",
    quote: "In the book's own words",
    pages: "Pages to check",
    recap:
      "Your practice shows these building blocks are still developing, so they are recapped first: ",
    noWhiteboard:
      "The whiteboard for this answer could not be verified, so only the text answer is shown.",
    solve: "Solve it step by step",
    consultation: "Open Consultation",
  },
  si: {
    exact: "✓ පිළිතුර NIE පොතේ ඇත",
    fromBooks: "NIE පොත් ඇසුරින්",
    closest: "NIE පොත්වල ඇති ළඟම කරුණු",
    notInBooks: "NIE පොත්වල නැත",
    quote: "පොතේ ඇති වාක්‍යය",
    pages: "බලා තහවුරු කරගත යුතු පිටු",
    recap: "ඔබේ පුහුණුව අනුව තවම ශක්තිමත් නැති මූලික කරුණු මුලින් කෙටියෙන් මතක් කළා: ",
    noWhiteboard: "මෙම පිළිතුර සඳහා පුවරුව පරීක්ෂා කළ නොහැකි විය; පෙළ පිළිතුර පමණක් පෙන්වයි.",
    solve: "පියවරෙන් පියවර විසඳන්න",
    consultation: "Consultation පිටුවට යන්න",
  },
} as const;

type Labels = (typeof LABELS)[Language];

/** What the student should know first: how well the books match the question. */
function matchBadge(reply: AskResponse, labels: Labels): [BadgeTone, string] | null {
  if (reply.book_quote) return ["good", labels.exact];
  if (reply.status === "exact") return ["neutral", labels.fromBooks];
  if (reply.status === "closest") return ["warn", labels.closest];
  if (reply.status === "not_in_books") return ["warn", labels.notInBooks];
  return null;
}

/** Where to go when the books do not have the exact answer. */
function NextStep({ question, reply, labels }: AnswerProps & { labels: Labels }) {
  if (reply.status === "closest" || reply.status === "not_in_books") {
    const ask = new URLSearchParams({ ask: question }).toString();
    return (
      // In a new tab, because leaving this page ends the chat.
      <Link
        className={buttonClass("secondary", "sm")}
        target="_blank"
        to={`/tutor/worked-example?${ask}`}
      >
        {labels.solve}
      </Link>
    );
  }
  if (reply.status === "personal") {
    return (
      <Link className={buttonClass("secondary", "sm")} to="/tutor/consultation">
        {labels.consultation}
      </Link>
    );
  }
  return null;
}

interface AnswerProps {
  question: string;
  reply: AskResponse;
}

function Answer({
  question,
  language,
  reply,
  canListen,
}: AnswerProps & { language: Language; canListen: boolean }) {
  const labels = LABELS[language];
  const badge = matchBadge(reply, labels);
  const { book_quote: quote, whiteboard, prerequisite_recaps: recaps = [] } = reply;
  return (
    <TutorBubble language={language}>
      {badge ? <Badge tone={badge[0]}>{badge[1]}</Badge> : null}
      <p className="whitespace-pre-wrap wrap-anywhere">
        <FormattedText text={reply.answer} />
      </p>

      {quote ? (
        <figure className="rounded-r-xl border-l-4 border-brand-300 bg-brand-50/70 px-3 py-2">
          <figcaption className="text-xs font-semibold text-brand-700">{labels.quote}</figcaption>
          <blockquote className="mt-0.5 text-sm text-slate-800" lang="en">
            <ChemText text={quote.text} />
          </blockquote>
        </figure>
      ) : null}

      {whiteboard && whiteboard.status !== "rejected" ? (
        <Whiteboard language={language} result={whiteboard} />
      ) : null}
      {whiteboard?.status === "rejected" ? (
        <p className="text-xs text-slate-500" role="note">
          {labels.noWhiteboard}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        {canListen ? <SpeakButton language={language} text={reply.answer} /> : null}
        <NextStep labels={labels} question={question} reply={reply} />
      </div>

      {recaps.length > 0 ? (
        <p className="rounded-2xl bg-brand-50 px-3 py-1.5 text-xs text-brand-800" role="note">
          {labels.recap}
          {recaps.map((recap) => `${recap.name} (Unit ${recap.unit})`).join(", ")}
        </p>
      ) : null}
      {reply.citations.length > 0 ? (
        <div className="border-t border-slate-200 pt-2 text-xs text-slate-500">
          <p className="font-semibold">{labels.pages}:</p>
          <CitationList citations={reply.citations} />
        </div>
      ) : null}
    </TutorBubble>
  );
}

export function ChatMessageItem({
  message,
  canListen,
}: {
  message: ChatMessage;
  /** False while a voice chat is running: it reads the answers itself. */
  canListen: boolean;
}) {
  if (message.from === "tutor") return <Answer {...message} canListen={canListen} />;
  return <StudentBubble text={message.text} />;
}
