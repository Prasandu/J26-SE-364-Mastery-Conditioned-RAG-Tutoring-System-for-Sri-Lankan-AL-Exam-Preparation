import { Button } from "@/components/Button";
import { useEffect, useRef, type ReactNode } from "react";

import type { Language } from "../../types/tutor";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: { thinking: "Thinking...", retry: "Try again" },
  si: { thinking: "සිතමින් පවතී...", retry: "නැවත උත්සාහ කරන්න" },
} as const;

function Thinking({ label }: { label: string }) {
  return (
    <p className="flex w-fit items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm text-slate-500 shadow-sm">
      <span aria-hidden="true" className="flex gap-1">
        <span className="size-1.5 animate-bounce rounded-full bg-brand-400" />
        <span className="size-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:0.15s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:0.3s]" />
      </span>
      {label}
    </p>
  );
}

interface MessageLogProps<Message> {
  /** What this talk is, for a screen reader. */
  label: string;
  language: Language;
  messages: Message[];
  children: (message: Message) => ReactNode;
  /** Shown before the first message. */
  start: ReactNode;
  waiting: boolean;
  /** Why the last question got no answer, or an empty text. */
  problem: string;
  onRetry: () => void;
}

/** The messages so far. It keeps the newest question, and so the top of its answer, in view. */
export function MessageLog<Message extends { from: string }>({
  label,
  language,
  messages,
  children,
  start,
  waiting,
  problem,
  onRetry,
}: MessageLogProps<Message>) {
  const labels = LABELS[language];
  const log = useRef<HTMLDivElement>(null);
  const newestQuestion = useRef<HTMLDivElement>(null);
  const newest = messages.map((message) => message.from).lastIndexOf("student");

  useEffect(() => {
    if (!log.current || !newestQuestion.current) return;
    log.current.scrollTop = newestQuestion.current.offsetTop - log.current.offsetTop - 16;
  }, [messages, waiting, problem]);

  return (
    <div
      aria-label={label}
      className="flex-1 space-y-4 overflow-y-auto px-4 py-5 motion-safe:scroll-smooth sm:px-6"
      ref={log}
      role="log"
    >
      {messages.length === 0 ? start : null}
      {messages.map((message, index) => (
        <div key={index} ref={index === newest ? newestQuestion : null}>
          {children(message)}
        </div>
      ))}
      {waiting ? <Thinking label={labels.thinking} /> : null}
      {problem ? (
        <div
          className="flex w-fit flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700"
          role="alert"
        >
          {problem}
          <Button onClick={onRetry} size="sm" variant="secondary">
            {labels.retry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
