import { ChemText } from "@/components/ChemText";

import type { WrongAnswer } from "../../types/practice";

interface QuestionListProps {
  questions: WrongAnswer[];
  selected: number | null;
  onSelect: (id: number) => void;
}

/** Every wrong answer, by number and topic. On a small screen also the start of its wording. */
export function QuestionList({ questions, selected, onSelect }: QuestionListProps) {
  const done = questions.filter((question) => question.status === "reviewed").length;
  return (
    <nav aria-label="Wrong answers">
      <p className="px-3 pb-2 text-xs text-slate-500">
        {done} of {questions.length} done
      </p>
      <ol className="space-y-0.5">
        {questions.map((question, index) => (
          <li key={question.id}>
            <button
              aria-current={selected === question.id}
              className={`flex w-full items-baseline gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                selected === question.id
                  ? "bg-brand-50 font-medium text-brand-900"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
              onClick={() => onSelect(question.id)}
              title={question.question_text}
              type="button"
            >
              <span className="w-5 shrink-0 text-right tabular-nums text-slate-500">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{question.topic}</span>
                <span className="block truncate text-xs font-normal text-slate-500 lg:hidden">
                  <ChemText text={question.question_text} />
                </span>
              </span>
              {question.status === "reviewed" ? (
                <span className="text-emerald-700">
                  ✓<span className="sr-only"> Done</span>
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
