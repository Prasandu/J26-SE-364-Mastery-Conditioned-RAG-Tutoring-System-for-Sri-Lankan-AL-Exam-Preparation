import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { ChemText } from "@/components/ChemText";
import { QuestionText } from "@/components/QuestionText";
import { askTutorLink } from "@/lib/links";
import { useState } from "react";
import { Link } from "react-router-dom";

import { explainQuestion } from "../../services/practiceApi";
import type { ReportItem } from "../../types/report";
import type { Solution } from "../../types/solution";
import { AnswerText } from "../review/AnswerText";
import { SolutionView } from "../solution/SolutionView";

const LINK = "font-medium text-brand-700 underline";

/** One wrong answer: what the student wrote, the right answer, and how to get it. */
export function ReportItemCard({ item, number }: { item: ReportItem; number: number }) {
  const [solution, setSolution] = useState<Solution | null>(item.solution);
  const [solving, setSolving] = useState(false);
  const [problem, setProblem] = useState("");
  const id = item.flagged_question_id;

  async function solve(questionId: number) {
    setProblem("");
    setSolving(true);
    try {
      setSolution((await explainQuestion(questionId)).solution);
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSolving(false);
    }
  }

  return (
    <div className="space-y-3 text-sm text-slate-800">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold text-slate-900">
          {number}. {item.topic}
        </h2>
        <Badge tone={item.done ? "good" : "warn"}>{item.done ? "✓ Done" : "To do"}</Badge>
        {item.paper ? <span className="text-xs text-slate-500">{item.paper}</span> : null}
      </header>
      {item.sub_topic ? <p className="text-xs text-slate-500">{item.sub_topic}</p> : null}

      <QuestionText text={item.question_text} />
      {item.options.some((option) => option.text) ? (
        <ul className="space-y-0.5 pl-2">
          {item.options.map((option) => (
            <li key={option.label}>
              ({option.label}) <ChemText text={option.text} />
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-rose-900">
          <h3 className="text-xs font-semibold uppercase tracking-widest">Your answer</h3>
          {item.your_answers.map((answer) => (
            <div key={answer}>
              <AnswerText answer={answer} options={item.options} />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-emerald-900">
          <h3 className="text-xs font-semibold uppercase tracking-widest">
            {item.right_answer?.startsWith("- ") ? "What was missing" : "Right answer"}
          </h3>
          {item.right_answer ? (
            <AnswerText answer={item.right_answer} options={item.options} />
          ) : (
            "Not given on the paper. Open the steps below."
          )}
        </div>
      </div>

      {item.written_steps ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            How to get it
          </h3>
          <p className="mt-1 whitespace-pre-wrap">
            <ChemText text={item.written_steps} />
          </p>
        </div>
      ) : null}
      {solution ? <SolutionView language="en" solution={solution} startOpen /> : null}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2" data-html2canvas-ignore>
        {id !== null && solution?.status !== "solved" ? (
          <Button disabled={solving} onClick={() => void solve(id)} size="sm" variant="secondary">
            {solving ? "Working it out. This can take a minute..." : "Show how to get it"}
          </Button>
        ) : null}
        {id !== null && !item.done ? (
          <Link className={LINK} to={`/tutor/practice?question=${id}`}>
            Try it again
          </Link>
        ) : null}
        <Link className={LINK} to={askTutorLink(`Explain ${item.sub_topic ?? item.topic}`)}>
          Learn this topic in Chat
        </Link>
      </div>
      {problem ? (
        <p className="text-rose-700" role="alert">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
