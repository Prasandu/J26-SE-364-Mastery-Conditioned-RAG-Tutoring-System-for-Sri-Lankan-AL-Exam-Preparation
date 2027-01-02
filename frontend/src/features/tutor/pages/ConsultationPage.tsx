import { Button } from "@/components/Button";
import { useState } from "react";

import { CallButtons } from "../components/consultation/CallButtons";
import { HelpLines } from "../components/consultation/HelpLines";
import { LanguageSwitch } from "../components/LanguageSwitch";
import { StudentBubble, TutorBubble } from "../components/tutor/bubbles";
import { ChatInput } from "../components/tutor/ChatInput";
import { FormattedText } from "../components/tutor/FormattedText";
import { MessageLog } from "../components/tutor/MessageLog";
import { StartScreen } from "../components/tutor/StartScreen";
import { SpeakButton } from "../components/voice/SpeakButton";
import { useConversation } from "../hooks/useConversation";
import { consult } from "../services/consultationApi";
import type { ConsultResponse } from "../types/consultation";
import type { ConversationMessage, Language } from "../types/tutor";

const MAX_HISTORY = 6; // MAX_TALK_HISTORY in services/tutor

// Sinhala strings are a draft translation until they are reviewed.
const LABELS = {
  en: {
    about: "A place to talk about how you are doing",
    talk: "Consultation",
    newTalk: "New talk",
    start: "How are you doing today?",
    startDetail:
      "I'm here to listen. Studies, stress, home, friends: you can tell me anything, and I won't judge.",
    examples: [
      "I am stressed about the exam.",
      "I can't focus when I study.",
      "My marks are low and I feel like giving up.",
      "I have a problem at home.",
    ],
    placeholder: "Write what is on your mind...",
    privacy:
      "This talk is not saved. Your words go to the Groq AI service to get a reply. It is an AI, not a doctor or a counsellor.",
  },
  si: {
    about: "ඔයාට කොහොමද කියලා කතා කරන්න තැනක්",
    talk: "උපදේශනය",
    newTalk: "අලුත් කතාබහක්",
    start: "අද ඔයාට කොහොමද?",
    startDetail: "මම අහගෙන ඉන්නවා. හිතේ තියෙන ඕනෑම දෙයක් කියන්න.",
    examples: [
      "විභාගය ගැන මට ගොඩක් බයයි.",
      "පාඩම් කරද්දී හිත එකතු කරගන්න බැහැ.",
      "මගේ ලකුණු අඩුයි, අත්හරින්න හිතෙනවා.",
      "ගෙදර ප්‍රශ්නයක් තියෙනවා.",
    ],
    placeholder: "ඔයාගේ හිතේ තියෙන දේ ලියන්න...",
    privacy:
      "මේ කතාබහ save කරන්නේ නැහැ. උත්තරයක් ගන්න ඔයාගේ වචන Groq AI සේවාවට යනවා. මේක AI එකක්, වෛද්‍යවරයෙක් හෝ උපදේශකවරයෙක් නෙවෙයි.",
  },
} as const;

function ConsultMessage({ message }: { message: ConversationMessage<ConsultResponse> }) {
  if (message.from === "student") return <StudentBubble text={message.text} />;
  const { reply } = message;
  return (
    <TutorBubble language={reply.language}>
      <p className="whitespace-pre-wrap wrap-anywhere">
        <FormattedText text={reply.answer} />
      </p>
      {reply.status === "help_lines" ? (
        <CallButtons language={reply.language} text={reply.answer} />
      ) : null}
      <SpeakButton language={reply.language} text={reply.answer} />
    </TutorBubble>
  );
}

/** Consultation: the student talks about how they feel, and the AI listens and guides them. */
export function ConsultationPage() {
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const talk = useConversation<ConsultResponse, null>({
    send: ({ question, language: spoken, history }) => consult(question, spoken, history),
    isContext: () => true,
    maxHistory: MAX_HISTORY,
  });
  const labels = LABELS[language];
  const newest = talk.messages.at(-1);
  const shortAnswers = newest?.from === "tutor" ? newest.reply.short_answers : [];

  function say(message: string) {
    void talk.ask(message, language, null);
  }

  function send() {
    const message = input.trim();
    if (!message || talk.waiting) return;
    setInput("");
    say(message);
  }

  return (
    <div className="flex h-[calc(100svh-8rem)] min-h-[30rem] flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-glass backdrop-blur-xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-white/70 px-5 py-3.5 backdrop-blur">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="glass-ball size-9 shrink-0" />
          <div>
            <h1 className="text-base font-semibold leading-tight text-slate-900">Consultation</h1>
            <p className="text-xs text-slate-500">{labels.about}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {talk.messages.length > 0 ? (
            <Button onClick={talk.startNew} size="sm" variant="ghost">
              {labels.newTalk}
            </Button>
          ) : null}
          <LanguageSwitch language={language} onChange={setLanguage} />
        </div>
      </header>
      <HelpLines language={language} />

      <MessageLog
        label={labels.talk}
        language={language}
        messages={talk.messages}
        onRetry={talk.retry}
        problem={talk.problem}
        start={
          <StartScreen
            detail={labels.startDetail}
            examples={labels.examples}
            onExample={say}
            title={labels.start}
          />
        }
        waiting={talk.waiting}
      >
        {(message) => <ConsultMessage message={message} />}
      </MessageLog>

      <footer className="border-t border-slate-200/70 bg-white/70 p-3 backdrop-blur sm:p-4">
        <div className="mx-auto max-w-4xl">
          {shortAnswers.length > 0 ? (
            <div className="mb-2 flex flex-wrap justify-center gap-2">
              {shortAnswers.map((answer) => (
                <Button key={answer} onClick={() => say(answer)} size="sm" variant="secondary">
                  {answer}
                </Button>
              ))}
            </div>
          ) : null}
          <ChatInput
            language={language}
            onChange={setInput}
            onSend={send}
            placeholder={labels.placeholder}
            value={input}
            waiting={talk.waiting}
          />
          {shortAnswers.length === 0 ? (
            <p className="mt-2 text-center text-xs text-slate-500">{labels.privacy}</p>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
