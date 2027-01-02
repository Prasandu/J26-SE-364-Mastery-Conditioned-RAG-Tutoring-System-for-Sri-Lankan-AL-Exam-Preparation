import { ChemText } from "@/components/ChemText";

import { MAX_NEW_ANSWER_LENGTH } from "../../services/practiceApi";
import type { WrongAnswer } from "../../types/practice";
import { MicButton } from "../voice/MicButton";

interface AnswerBoxProps {
  question: WrongAnswer;
  value: string;
  onChange: (answer: string) => void;
  /** Words from the microphone. The student may have typed more while they were on their way. */
  onSpoken: (text: string) => void;
  disabled: boolean;
}

/** Where the student answers again: the options as buttons, or a box to write in. */
export function AnswerBox({ question, value, onChange, onSpoken, disabled }: AnswerBoxProps) {
  if (question.options.length > 0) {
    return (
      <div
        aria-label="Options"
        className={
          question.options.some((option) => option.text) ? "grid gap-2" : "flex flex-wrap gap-2"
        }
        role="group"
      >
        {question.options.map((option) => {
          const picked = value === option.label;
          return (
            <button
              aria-pressed={picked}
              className={`flex items-baseline gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition disabled:opacity-60 ${
                picked
                  ? "border-brand-500 bg-brand-50 font-medium text-brand-900 ring-2 ring-brand-400/30"
                  : "border-slate-200 bg-white text-slate-700 hover:border-brand-300"
              }`}
              disabled={disabled}
              key={option.label}
              onClick={() => onChange(option.label)}
              type="button"
            >
              <span className="text-slate-500">({option.label})</span>
              <span className="min-w-0 flex-1">
                <ChemText text={option.text} />
              </span>
              {option.label === question.submitted_answer ? (
                <span className="shrink-0 text-xs font-normal text-rose-700">Your answer ✗</span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <textarea
        aria-label="Your new answer"
        className="field field-sizing-content max-h-72 min-h-20 min-w-0 flex-1 resize-y px-4 py-3 text-sm leading-relaxed"
        maxLength={MAX_NEW_ANSWER_LENGTH}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write your new answer..."
        value={value}
      />
      <MicButton disabled={disabled} language="en" onTranscribed={onSpoken} />
    </div>
  );
}
