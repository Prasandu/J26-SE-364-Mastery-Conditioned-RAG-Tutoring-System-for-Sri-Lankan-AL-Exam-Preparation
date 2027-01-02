import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { ChemText } from "@/components/ChemText";
import { QuestionText } from "@/components/QuestionText";
import { useState, type ReactNode } from "react";

import type { Calculation, Solution, SolutionStep } from "../../types/solution";
import type { Language } from "../../types/tutor";
import { CitationList } from "../tutor/CitationList";
import { ChemEquation } from "../whiteboard/ChemEquation";
import { STEP_LABELS } from "../whiteboard/stepLabels";
import { readableMath } from "./readableMath";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: {
    ...STEP_LABELS.en,
    section: "Solution",
    question: "Your question",
    idea: "The idea",
    why: "Why:",
    checked: "✓ Checked",
    notChecked: "Not checked",
    answer: "Answer",
    commonMistake: "A mistake students often make:",
    yourMistake: "What may have gone wrong in your answer:",
    bookPages: "Book pages used",
    notFromBooks:
      "This is not from the NIE books. The AI used its own knowledge, so check it with your teacher.",
    aiNote:
      "An AI wrote this solution. The server worked out again each number marked “Checked”, but it cannot check the method. This is not a mark.",
  },
  si: {
    ...STEP_LABELS.si,
    section: "විසඳුම",
    question: "ඔබේ ප්‍රශ්නය",
    idea: "මූලික අදහස",
    why: "ඇයි:",
    checked: "✓ පරීක්ෂා කළා",
    notChecked: "පරීක්ෂා කර නැත",
    answer: "පිළිතුර",
    commonMistake: "සිසුන් නිතර කරන වැරදීමක්:",
    yourMistake: "ඔබේ පිළිතුරේ වැරදුණා විය හැකි දේ:",
    bookPages: "භාවිත කළ පොත් පිටු",
    notFromBooks:
      "මෙය NIE පොත්වලින් ලබාගත් විසඳුමක් නොවේ. AI තම දැනුමෙන් විසඳා ඇති නිසා, ඔබේ ගුරුවරයාගෙන් පරීක්ෂා කර ගන්න.",
    aiNote:
      "මෙය AI මගින් ලියූ විසඳුමකි. “පරීක්ෂා කළා” ලෙස සලකුණු කළ සංඛ්‍යා සේවාදායකය නැවත ගණනය කර ඇත, නමුත් ක්‍රමය නිවැරදිදැයි එයට පරීක්ෂා කළ නොහැක. මෙය ලකුණක් නොවේ.",
  },
} as const;

type Labels = (typeof LABELS)[Language];

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500">{title}</h2>
      <div className="mt-1 text-sm leading-relaxed text-slate-800">{children}</div>
    </div>
  );
}

function CalculationLine({ calculation, labels }: { calculation: Calculation; labels: Labels }) {
  // The AI may write more than the number in the result: "pH = 2.87" or "≈ 2.87".
  const result = calculation.result.split(/[=≈]/).at(-1)?.trim();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-slate-50 p-2">
      <p className="text-base">
        <ChemText text={readableMath(calculation.formula)} />
        {result ? " = " : null}
        {result ? <ChemText text={readableMath(result)} /> : null}
      </p>
      <Badge tone={calculation.checked ? "good" : "neutral"}>
        {calculation.checked ? labels.checked : labels.notChecked}
      </Badge>
    </div>
  );
}

function Step({ step, number, labels }: { step: SolutionStep; number: number; labels: Labels }) {
  return (
    <li className="animate-page flex gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white"
      >
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-2 text-sm leading-relaxed text-slate-800">
        {step.title ? (
          <h3 className="text-base font-semibold text-slate-900">
            <ChemText text={step.title} />
          </h3>
        ) : null}
        {step.explanation ? (
          <p className="whitespace-pre-wrap">
            <ChemText text={step.explanation} />
          </p>
        ) : null}
        {step.equation ? <ChemEquation caption={labels.balanced} equation={step.equation} /> : null}
        {step.equation_text ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-slate-50 p-2">
            <p className="text-base">
              <ChemText text={step.equation_text} />
            </p>
            <Badge>{labels.notChecked}</Badge>
          </div>
        ) : null}
        {step.calculation ? (
          <CalculationLine calculation={step.calculation} labels={labels} />
        ) : null}
        {step.why ? (
          <p className="text-slate-600">
            <strong>{labels.why}</strong> <ChemText text={step.why} />
          </p>
        ) : null}
      </div>
    </li>
  );
}

function FinalAnswer({
  solution,
  labels,
  mistakeLabel,
}: {
  solution: Solution;
  labels: Labels;
  mistakeLabel: string;
}) {
  return (
    <div className="animate-page rounded-2xl border border-brand-200 bg-brand-50 p-4">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-brand-700">
        {labels.answer}
      </h3>
      <p className="mt-1 text-lg font-semibold text-slate-900">
        <ChemText text={solution.answer} />
      </p>
      {solution.common_mistake ? (
        <p className="mt-2 text-sm text-amber-800">
          <strong>{mistakeLabel}</strong> <ChemText text={solution.common_mistake} />
        </p>
      ) : null}
    </div>
  );
}

/**
 * A solved question, one step at a time. The answer comes after the last step, so the
 * student can think ahead. Every string is shown as plain text, never as HTML.
 */
export function SolutionView({
  question,
  solution,
  language,
  startOpen = false,
}: {
  /** Left out when the page already shows it: then it is a question the student got wrong. */
  question?: string;
  solution: Solution;
  language: Language;
  /** Show every step from the start, as in the report. */
  startOpen?: boolean;
}) {
  const labels = LABELS[language];
  const [shown, setShown] = useState(startOpen ? solution.steps.length : 1);

  if (solution.status !== "solved") {
    return (
      <p
        className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        lang={language}
        role="status"
      >
        {solution.message}
      </p>
    );
  }

  const total = solution.steps.length;
  const finished = shown >= total;
  return (
    <section
      aria-label={labels.section}
      className="space-y-5 rounded-3xl border border-white/80 bg-white/80 p-5 shadow-glass backdrop-blur-xl sm:p-6"
      lang={language}
    >
      {question ? (
        <Part title={labels.question}>
          <QuestionText text={question} />
        </Part>
      ) : null}
      {solution.from_books ? null : (
        <p
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
          role="note"
        >
          {labels.notFromBooks}
        </p>
      )}
      {solution.idea ? (
        <Part title={labels.idea}>
          <ChemText text={solution.idea} />
        </Part>
      ) : null}
      {solution.given.length > 0 ? (
        <Part title={labels.given}>
          <ul className="list-inside list-disc">
            {solution.given.map((fact) => (
              <li key={fact}>
                <ChemText text={fact} />
              </li>
            ))}
          </ul>
        </Part>
      ) : null}

      <div aria-live="polite" className="space-y-3">
        <ol aria-label={labels.steps} className="space-y-3">
          {solution.steps.slice(0, shown).map((step, index) => (
            <Step key={index} labels={labels} number={index + 1} step={step} />
          ))}
        </ol>
        {finished ? (
          <FinalAnswer
            labels={labels}
            mistakeLabel={question ? labels.commonMistake : labels.yourMistake}
            solution={solution}
          />
        ) : null}
      </div>
      {finished ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setShown(shown + 1)} type="button">
            {labels.next}
          </Button>
          <Button onClick={() => setShown(total)} type="button" variant="secondary">
            {labels.showAll}
          </Button>
          <span className="text-sm tabular-nums text-slate-500">
            {shown} / {total}
          </span>
        </div>
      )}

      <div className="space-y-2 border-t border-slate-200 pt-3 text-xs text-slate-500">
        {solution.citations.length > 0 ? (
          <div>
            <p className="font-semibold">{labels.bookPages}:</p>
            <CitationList citations={solution.citations} />
          </div>
        ) : null}
        <p>{labels.aiNote}</p>
      </div>
    </section>
  );
}
