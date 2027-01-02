import type { ChatMessage, Language } from "../../types/tutor";
import { ChatMessageItem } from "./ChatMessageItem";
import { MessageLog } from "./MessageLog";
import { StartScreen } from "./StartScreen";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: {
    chat: "Chat",
    start: "Ask anything from the A/L Chemistry syllabus",
    startDetail: "The answer comes from the NIE books, with the page to check.",
  },
  si: {
    chat: "සංවාදය",
    start: "A/L රසායන විද්‍යා විෂය නිර්දේශයෙන් ඕනෑම දෙයක් අසන්න",
    startDetail: "පිළිතුර NIE පොත්වලින් ලැබේ. බලා තහවුරු කරගත යුතු පිටුව ද පෙන්වයි.",
  },
} as const;

const EXAMPLES: Record<Language, readonly string[]> = {
  en: [
    "State Hund's rule.",
    "What is electronegativity?",
    "What is the difference between ionic and metallic bonds?",
    "What is the flame test used for?",
  ],
  si: ["මෝලයක් කියන්නේ මොකක්ද?", "අයනික බන්ධන යනු කුමක්ද?", "විද්‍යුත් සෘණතාව යනු කුමක්ද?"],
};

interface ChatLogProps {
  messages: ChatMessage[];
  waiting: boolean;
  /** Why the last question got no answer, or an empty text. */
  problem: string;
  language: Language;
  /** The voice chat asks the questions and reads the answers, so their buttons are away. */
  voiceOn: boolean;
  onRetry: () => void;
  onExample: (question: string) => void;
}

/** The Chemistry chat so far. */
export function ChatLog({ language, voiceOn, onExample, ...talk }: ChatLogProps) {
  const labels = LABELS[language];
  return (
    <MessageLog
      {...talk}
      label={labels.chat}
      language={language}
      start={
        <StartScreen
          detail={labels.startDetail}
          examples={EXAMPLES[language]}
          onExample={onExample}
          title={labels.start}
          voiceOn={voiceOn}
        />
      }
    >
      {(message) => <ChatMessageItem canListen={!voiceOn} message={message} />}
    </MessageLog>
  );
}
