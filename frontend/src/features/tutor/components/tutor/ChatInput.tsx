import { Button } from "@/components/Button";
import { TUTOR_QUESTION_LIMIT } from "@/lib/links";
import type { Dispatch, KeyboardEvent, SetStateAction } from "react";

import type { Language } from "../../types/tutor";
import { SendIcon } from "../icons";
import { MicButton } from "../voice/MicButton";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: { send: "Send" },
  si: { send: "යවන්න" },
} as const;

interface ChatInputProps {
  placeholder: string;
  value: string;
  onChange: Dispatch<SetStateAction<string>>;
  onSend: () => void;
  language: Language;
  /** An answer is on its way. The student can already type the next question. */
  waiting: boolean;
}

/** Where the student types a question, or says it with the microphone. */
export function ChatInput({
  placeholder,
  value,
  onChange,
  onSend,
  language,
  waiting,
}: ChatInputProps) {
  const labels = LABELS[language];

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter also finishes a Sinhala word that is still being typed.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSend();
  }

  // The student may have typed more while the words were on their way.
  function addSpoken(text: string) {
    onChange((typed) => `${typed} ${text}`.trim().slice(0, TUTOR_QUESTION_LIMIT));
  }

  return (
    <div className="flex flex-wrap items-end gap-2 rounded-3xl border border-slate-200 bg-white p-2 shadow-lg shadow-brand-900/5 transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-400/15">
      <textarea
        aria-label={placeholder}
        className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-sm focus:outline-none"
        lang={language}
        maxLength={TUTOR_QUESTION_LIMIT}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={1}
        value={value}
      />
      <MicButton disabled={waiting} language={language} onTranscribed={addSpoken} />
      <Button disabled={waiting || !value.trim()} onClick={onSend}>
        {labels.send}
        <SendIcon />
      </Button>
    </div>
  );
}
