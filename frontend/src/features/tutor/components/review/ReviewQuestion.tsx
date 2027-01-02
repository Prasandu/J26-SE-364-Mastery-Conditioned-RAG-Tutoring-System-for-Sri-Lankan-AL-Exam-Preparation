import { Button } from "@/components/Button";
import { ErrorBox } from "@/components/ErrorBox";
import LoadingState from "@/components/LoadingState";
import { QuestionText } from "@/components/QuestionText";
import { useState } from "react";

import {
  checkNewAnswer,
  explainQuestion,
  getHint,
  MAX_NEW_ANSWER_LENGTH,
} from "../../services/practiceApi";
import type { CheckResponse, ExplainResponse, ReviewHint, WrongAnswer } from "../../types/practice";
import { HintPanel } from "../hints/HintPanel";
import { MisconceptionNote } from "../hints/MisconceptionNote";
import { SolutionView } from "../solution/SolutionView";
import { AnswerBox } from "./AnswerBox";
import { AnswerText } from "./AnswerText";

type Work = "checking" | "hint" | "solving";

// On a wide screen the question and the help stand side by side, and each scrolls by itself.
const COLUMN = "lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-width:thin]";

function feedback({ correct, points_found, points_total }: CheckResponse, written: boolean) {
  if (correct) return "Correct! Well done.";
  if (correct === null) {
    return written
      ? "Your answer could not be checked just now. Please try again in a minute."
      : "There is no marked answer for this question, so it cannot be checked. Open the full solution.";
  }
  if (points_total === null) return "Not quite. Try again, or get a hint.";
  return `Your new answer makes ${points_found} of the ${points_total} marking points you missed. Add what is missing, or get a hint.`;
}

interface ReviewQuestionProps {
  question: WrongAnswer;
  onChange: (question: WrongAnswer) => void;
  /** Opens the next question to do. Null when there is none. */
  onNext: (() => void) | null;
}

/** One wrong answer to try again. Hints and the full solution are beside it. */
export function ReviewQuestion({ question, onChange, onNext }: ReviewQuestionProps) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [hints, setHints] = useState<ReviewHint[]>([]);
  const [explained, setExplained] = useState<ExplainResponse | null>(null);
  const [work, setWork] = useState<Work | null>(null);
  const [problem, setProblem] = useState<{ in: Work; text: string } | null>(null);
  const done = question.status === "reviewed";
  const noMoreHints = hints.at(-1)?.more === false;

  async function run(kind: Work, action: () => Promise<void>) {
    setProblem(null);
    setWork(kind);
    try {
      await action();
    } catch (cause) {
      setProblem({ in: kind, text: cause instanceof Error ? cause.message : String(cause) });
    } finally {
      setWork(null);
    }
  }

  const check = () =>
    run("checking", async () => {
      setResult(null);
      const checked = await checkNewAnswer(question.id, answer.trim());
      setResult(checked);
      onChange(checked.question);
    });

  const askHint = () =>
    run("hint", async () => {
      const hint = await getHint(question.id);
      if (hint.status === "no_context" || hint.status === "unavailable") {
        setProblem({ in: "hint", text: hint.content });
      } else setHints((shown) => [...shown, hint]);
    });

  const solve = () =>
    run("solving", async () => {
      const reply = await explainQuestion(question.id);
      setExplained(reply);
      onChange(reply.question);
    });

  function change(next: string) {
    setAnswer(next);
    setResult(null);
  }

  function addSpoken(text: string) {
    setAnswer((typed) => `${typed} ${text}`.trim().slice(0, MAX_NEW_ANSWER_LENGTH));
  }

  return (
    <article
      className={`h-full overflow-y-auto lg:grid lg:overflow-hidden ${
        explained ? "lg:grid-cols-2" : "lg:grid-cols-[1fr_22rem]"
      }`}
    >
      <div className={`space-y-4 px-4 py-5 sm:px-6 ${COLUMN}`}>
        <div>
          <p className="text-xs text-slate-500">{question.topic}</p>
          <QuestionText text={question.question_text} />
        </div>

        {done || question.options.length === 0 ? (
          <div className="text-sm text-slate-600">
            <span className="font-medium">Your answer on the paper: </span>
            <AnswerText answer={question.submitted_answer} options={question.options} />
          </div>
        ) : null}
        {done ? (
          <div className="text-sm text-emerald-800" role="status">
            <p className="font-medium">✓ {result?.correct ? feedback(result, false) : "Done"}</p>
            {question.correct_answer ? (
              <div>
                <span className="font-medium">
                  {question.written ? "Marking points you missed: " : "Right answer: "}
                </span>
                <AnswerText answer={question.correct_answer} options={question.options} />
              </div>
            ) : null}
          </div>
        ) : (
          <AnswerBox
            disabled={work !== null}
            onChange={change}
            onSpoken={addSpoken}
            question={question}
            value={answer}
          />
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {done ? null : (
            <Button disabled={work !== null || !answer.trim()} onClick={check}>
              {work === "checking" ? "Checking..." : "Check"}
            </Button>
          )}
          {done && onNext ? <Button onClick={onNext}>Next question</Button> : null}
          {result && !done ? (
            <div className="min-w-0 flex-1" role="status">
              <p className="text-sm font-medium text-amber-800">
                {feedback(result, question.written)}
              </p>
              <MisconceptionNote note={result.misconception?.note ?? null} />
            </div>
          ) : null}
        </div>
        {problem?.in === "checking" ? <ErrorBox message={problem.text} /> : null}
      </div>

      <section
        aria-label="Help"
        className={`space-y-4 border-t border-slate-200/70 bg-slate-50/70 px-4 py-5 lg:border-l lg:border-t-0 ${COLUMN}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {done || noMoreHints || explained ? null : (
            <Button disabled={work !== null} onClick={askHint} size="sm" variant="secondary">
              {work === "hint"
                ? "Writing a hint..."
                : hints.length > 0
                  ? "Next hint"
                  : "Get a hint"}
            </Button>
          )}
          {explained ? null : (
            <Button disabled={work !== null} onClick={solve} size="sm" variant="secondary">
              Full solution
            </Button>
          )}
        </div>
        {hints.length === 0 && !explained && !done ? (
          <p className="text-sm text-slate-500">Stuck? Get a hint first. You can get up to four.</p>
        ) : null}
        {problem && problem.in !== "checking" ? <ErrorBox message={problem.text} /> : null}

        <HintPanel hints={hints} />
        {work === "solving" ? (
          <LoadingState label="Working out the solution. This can take a minute..." />
        ) : null}
        {explained ? <SolutionView language="en" solution={explained.solution} /> : null}
        {explained &&
        explained.solution.status !== "solved" &&
        explained.correct_answer &&
        !done ? (
          <p className="text-sm text-slate-800">
            <span className="font-medium">Right answer in the marking scheme: </span>
            <AnswerText answer={explained.correct_answer} options={question.options} />
          </p>
        ) : null}
      </section>
    </article>
  );
}
