import { ErrorBox } from "@/components/ErrorBox";
import LoadingState from "@/components/LoadingState";
import { PageTitle } from "@/components/PageTitle";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { LanguageSwitch } from "../components/LanguageSwitch";
import { QuestionBox } from "../components/solution/QuestionBox";
import { SolutionView } from "../components/solution/SolutionView";
import { MAX_QUESTION_LENGTH, solveQuestion } from "../services/teachingApi";
import type { Solution } from "../types/solution";
import type { Language } from "../types/tutor";

/** A question that was sent, with what came back. It keeps its own language. */
interface Asked {
  question: string;
  language: Language;
  solution: Solution;
}

/** Worked steps: any Chemistry question, solved one small step at a time. */
export function WorkedExamplePage() {
  // Opened from the chat: the question arrives typed in, and the student presses Solve.
  const [params] = useSearchParams();
  const [question, setQuestion] = useState(
    () => params.get("ask")?.slice(0, MAX_QUESTION_LENGTH) ?? "",
  );
  const [language, setLanguage] = useState<Language>("en");
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState("");
  const [asked, setAsked] = useState<Asked | null>(null);

  /** Words from the microphone or a photo. Once a question is solved, they start the next one. */
  function addText(text: string) {
    const solved = asked?.solution.status === "solved" && asked.question === question.trim();
    const kept = solved ? "" : question.trim();
    setQuestion(`${kept}\n${text}`.trim().slice(0, MAX_QUESTION_LENGTH));
  }

  async function solve() {
    const sent = question.trim();
    setError("");
    setAsked(null);
    setSolving(true);
    try {
      setAsked({ question: sent, language, solution: await solveQuestion(sent, language) });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSolving(false);
    }
  }

  const started = solving || error !== "" || asked !== null;
  return (
    <div className="space-y-5">
      <PageTitle
        actions={<LanguageSwitch language={language} onChange={setLanguage} />}
        eyebrow="AI tutor"
        title="Worked steps"
      >
        <p>
          Ask any Chemistry question. You see how to solve it one step at a time, with the reason
          for each step.
        </p>
      </PageTitle>

      <div
        className={
          started ? "space-y-5 lg:grid lg:grid-cols-[2fr_3fr] lg:gap-5" : "mx-auto max-w-3xl"
        }
      >
        <div>
          {/* The question stays in view beside a long solution. */}
          <div className="lg:sticky lg:top-24">
            <QuestionBox
              language={language}
              onAdd={addText}
              onChange={setQuestion}
              onSolve={solve}
              question={question}
              solving={solving}
            />
          </div>
        </div>
        <div className="min-w-0 space-y-5 empty:hidden">
          {solving ? (
            <LoadingState label="Working through your question. This can take a minute..." />
          ) : null}
          {error ? <ErrorBox message={error} /> : null}
          {asked ? (
            <SolutionView
              language={asked.language}
              question={asked.question}
              solution={asked.solution}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
