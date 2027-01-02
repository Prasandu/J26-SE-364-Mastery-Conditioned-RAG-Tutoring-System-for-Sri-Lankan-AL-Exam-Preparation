import { Button } from "@/components/Button";
import { ErrorBox } from "@/components/ErrorBox";
import LoadingState from "@/components/LoadingState";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { NotShownNote, PapersNote } from "../components/review/PapersNote";
import { QuestionList } from "../components/review/QuestionList";
import { ReviewQuestion } from "../components/review/ReviewQuestion";
import { useMarkedPapers } from "../hooks/useMarkedPapers";
import { allPapersRead, getWrongAnswers } from "../services/practiceApi";
import type { WrongAnswer } from "../types/practice";

const NONE: WrongAnswer[] = [];

/** Review mistakes: the student's wrong answers, to try again with hints or a full solution. */
export function ProblemSolvingPage() {
  const { data, papers, problem, change, retry } = useMarkedPapers(getWrongAnswers);
  const questions = data ?? NONE;
  // The report links to one question: /tutor/practice?question=7
  const [params] = useSearchParams();
  const [picked, setPicked] = useState<number | null>(Number(params.get("question")) || null);
  // A question that was opened stays there, so its hints are not lost when another is opened.
  const [opened, setOpened] = useState<number[]>([]);
  const [listOpen, setListOpen] = useState(false);

  const current = questions.find((question) => question.id === picked) ?? null;
  const next = questions.find(
    (question) => question.status === "pending" && question.id !== current?.id,
  );
  const place = current ? questions.indexOf(current) : -1;

  // Kept, so that the question on the page stays there when newer ones come in above it.
  if (current === null && questions.length > 0) setPicked(questions[0].id);

  function open(id: number) {
    setOpened([...opened, ...(current ? [current.id] : []), id]);
    setPicked(id);
    setListOpen(false);
  }

  function update(changed: WrongAnswer) {
    change((all) => all.map((question) => (question.id === changed.id ? changed : question)));
  }

  return (
    <div className="flex h-[calc(100svh-8rem)] min-h-[30rem] flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-glass backdrop-blur-xl">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-4 border-b border-slate-200/70 bg-white/70 px-4 py-3 sm:px-6">
        <h1 className="flex-1 whitespace-nowrap text-base font-semibold text-slate-900">
          Review mistakes
        </h1>
        {current ? (
          <>
            {listOpen ? null : (
              <nav aria-label="Questions" className="flex items-center gap-1 text-sm lg:hidden">
                <Button
                  aria-label="Question before this one"
                  disabled={place === 0}
                  onClick={() => open(questions[place - 1].id)}
                  size="sm"
                  variant="ghost"
                >
                  ←
                </Button>
                <span className="tabular-nums text-slate-600">
                  {place + 1} of {questions.length}
                </span>
                <Button
                  aria-label="Question after this one"
                  disabled={place === questions.length - 1}
                  onClick={() => open(questions[place + 1].id)}
                  size="sm"
                  variant="ghost"
                >
                  →
                </Button>
              </nav>
            )}
            <Button
              className="lg:hidden"
              onClick={() => setListOpen(!listOpen)}
              size="sm"
              variant="secondary"
            >
              {listOpen ? "Back" : "List"}
            </Button>
          </>
        ) : null}
      </header>

      {problem ? (
        <div className="space-y-3 p-4">
          <ErrorBox message={problem} />
          <Button onClick={retry} size="sm" variant="secondary">
            Try again
          </Button>
        </div>
      ) : null}
      {data || problem ? null : (
        <div className="p-4">
          <LoadingState label="Loading your wrong answers..." />
        </div>
      )}
      {data ? (
        <div className="px-4 pt-3 empty:hidden">
          <PapersNote onRetry={retry} papers={papers} />
        </div>
      ) : null}

      {questions.length === 0 && allPapersRead(papers) ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-lg font-medium text-slate-800">
            {papers.cannot_show > 0 ? "No questions to show here" : "No wrong answers yet"}
          </p>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Answer a paper. When it is marked, each question you got wrong comes here by itself.
          </p>
          <Link className="my-3 text-sm font-medium text-brand-700 underline" to="/papers">
            Go to the papers
          </Link>
          <div className="max-w-md">
            <NotShownNote papers={papers} />
          </div>
        </div>
      ) : null}

      {current ? (
        <div className="flex min-h-0 flex-1">
          <div
            className={`w-full space-y-4 overflow-y-auto p-3 [scrollbar-width:thin] lg:block lg:w-60 lg:shrink-0 lg:border-r lg:border-slate-200/70 ${
              listOpen ? "" : "hidden"
            }`}
          >
            <QuestionList onSelect={open} questions={questions} selected={current.id} />
            <NotShownNote papers={papers} />
          </div>
          {questions
            .filter((question) => question === current || opened.includes(question.id))
            .map((question) => (
              <div
                className={`min-w-0 flex-1 ${listOpen ? "hidden lg:block" : ""}`}
                hidden={question !== current}
                key={question.id}
              >
                <ReviewQuestion
                  onChange={update}
                  onNext={next ? () => open(next.id) : null}
                  question={question}
                />
              </div>
            ))}
        </div>
      ) : null}
    </div>
  );
}
