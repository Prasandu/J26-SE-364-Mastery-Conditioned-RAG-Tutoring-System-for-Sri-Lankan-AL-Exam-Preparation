import { Button } from "@/components/Button";
import { PageTitle } from "@/components/PageTitle";
import { useEffect, useState } from "react";
import { HintPanel } from "../components/hints/HintPanel";
import { InterventionPanel } from "../components/learning_state/InterventionPanel";
import { useAuth } from "../contexts/AuthContext";
import { checkAnswer, listQuestions, requestHint } from "../services/questionsApi";
import { checkFlaggedAnswer, getReviewQueue, requestFlaggedHint } from "../services/practiceApi";
import { getInterventions } from "../services/studentsApi";
import type { Intervention } from "../types/intervention";
import type { FlaggedQuestion } from "../types/practice";
import type { HintResponse, QuestionSummary } from "../types/question";

type PracticeMode = "questions" | "mistakes";

export function ProblemSolvingPage() {
  const { user } = useAuth();
  const studentId = user!.id;
  // "Practice Questions" (verified_questions) mode is hidden for now per
  // request — Review Mistakes is the only mode shown. The code/state for
  // "questions" mode is left in place (just unreachable via the UI) so
  // it's easy to re-enable later rather than ripping it out.
  const [mode] = useState<PracticeMode>("mistakes");

  const [questions, setQuestions] = useState<QuestionSummary[]>([]);
  const [selected, setSelected] = useState<QuestionSummary | null>(null);
  const [questionShownAt, setQuestionShownAt] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState<HintResponse[]>([]);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [interventions, setInterventions] = useState<Intervention[] | null>(null);
  const [checkingProgress, setCheckingProgress] = useState(false);

  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  // "Review Mistakes" — questions flagged wrong by other components
  // (e.g. model-paper marking), walked through step by step here.
  const [flaggedQuestions, setFlaggedQuestions] = useState<FlaggedQuestion[]>([]);
  const [flaggedLoading, setFlaggedLoading] = useState(false);
  const [flaggedError, setFlaggedError] = useState<string | null>(null);
  const [selectedFlagged, setSelectedFlagged] = useState<FlaggedQuestion | null>(null);
  const [flaggedAnswer, setFlaggedAnswer] = useState("");
  const [flaggedAttempts, setFlaggedAttempts] = useState(0);
  const [flaggedHints, setFlaggedHints] = useState<HintResponse[]>([]);
  const [flaggedFeedback, setFlaggedFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [flaggedActionLoading, setFlaggedActionLoading] = useState(false);

  function loadReviewQueue() {
    if (!studentId) return;
    setFlaggedLoading(true);
    setFlaggedError(null);
    getReviewQueue(studentId)
      .then((items) => {
        setFlaggedQuestions(items);
        setSelectedFlagged(items.length > 0 ? items[0] : null);
      })
      .catch((err) => {
        setFlaggedError(err instanceof Error ? err.message : "Could not load review queue");
      })
      .finally(() => setFlaggedLoading(false));
  }

  useEffect(() => {
    if (studentId) loadReviewQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  function selectFlagged(f: FlaggedQuestion) {
    setSelectedFlagged(f);
    setFlaggedAnswer("");
    setFlaggedAttempts(0);
    setFlaggedHints([]);
    setFlaggedFeedback(null);
    setFlaggedError(null);
  }

  const flaggedHasFinalSolution = flaggedHints.some((h) => h.level === 5);

  function dropFromQueue(id: number) {
    setFlaggedQuestions((prev) => prev.filter((f) => f.id !== id));
  }

  async function handleFlaggedSubmit() {
    if (!selectedFlagged || !flaggedAnswer.trim() || flaggedActionLoading) return;
    setFlaggedActionLoading(true);
    setFlaggedError(null);
    try {
      const result = await checkFlaggedAnswer(selectedFlagged.id, flaggedAnswer.trim());
      if (result.correct === true) {
        setFlaggedFeedback("correct");
        dropFromQueue(selectedFlagged.id);
      } else if (result.correct === false) {
        setFlaggedFeedback("incorrect");
        setFlaggedAttempts((prev) => prev + 1);
      } else {
        // No reference answer available to check against.
        setFlaggedError("No reference answer available — try a hint instead.");
      }
    } catch (err) {
      setFlaggedError(
        err instanceof Error ? err.message : "Something went wrong submitting your answer",
      );
    } finally {
      setFlaggedActionLoading(false);
    }
  }

  async function handleFlaggedGetHint(requestedFullSolution: boolean) {
    if (!selectedFlagged || flaggedActionLoading || flaggedHasFinalSolution) return;
    setFlaggedActionLoading(true);
    setFlaggedError(null);
    try {
      const hint = await requestFlaggedHint(
        selectedFlagged.id,
        flaggedAttempts,
        flaggedHints.length,
        requestedFullSolution,
      );
      setFlaggedHints((prev) => [...prev, hint]);
      if (hint.level === 5) dropFromQueue(selectedFlagged.id);
    } catch (err) {
      setFlaggedError(err instanceof Error ? err.message : "Something went wrong getting the hint");
    } finally {
      setFlaggedActionLoading(false);
    }
  }

  function loadQuestions() {
    setQuestionsLoading(true);
    setQuestionsError(null);
    listQuestions()
      .then((qs) => {
        setQuestions(qs);
        if (qs.length > 0) {
          setSelected(qs[0]);
          setQuestionShownAt(Date.now());
        }
      })
      .catch((err) => {
        setQuestionsError(
          err instanceof Error ? err.message : "Could not load questions from the server",
        );
      })
      .finally(() => setQuestionsLoading(false));
  }

  useEffect(() => {
    loadQuestions();
  }, []);

  function selectQuestion(q: QuestionSummary) {
    setSelected(q);
    setQuestionShownAt(Date.now());
    setAttempts(0);
    setHints([]);
    setAnswer("");
    setFeedback(null);
    setError(null);
  }

  const hasFinalSolution = hints.some((h) => h.level === 5);

  async function handleGetHint(requestedFullSolution: boolean) {
    if (!selected || !studentId || loading || hasFinalSolution) return;
    setLoading(true);
    setError(null);
    try {
      const hint = await requestHint(
        studentId,
        selected.question_code,
        attempts,
        hints.length,
        requestedFullSolution,
      );
      setHints((prev) => [...prev, hint]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong getting the hint");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!selected || !studentId || !answer.trim() || loading || questionShownAt === null) return;
    setLoading(true);
    setError(null);
    try {
      const timeSeconds = (Date.now() - questionShownAt) / 1000;
      const result = await checkAnswer(
        studentId,
        selected.question_code,
        answer.trim(),
        hints.length,
        timeSeconds,
      );
      if (result.correct) {
        setFeedback("correct");
      } else {
        setFeedback("incorrect");
        setAttempts((prev) => prev + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong submitting your answer");
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckProgress() {
    if (!studentId || checkingProgress) return;
    setCheckingProgress(true);
    try {
      const result = await getInterventions(studentId);
      setInterventions(result);
    } finally {
      setCheckingProgress(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle eyebrow="AI tutor" title="Review your mistakes">
        <p>Try the questions you got wrong again. Ask for a hint when you are stuck.</p>
      </PageTitle>

      <div className="flex min-h-[30rem] flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/80 shadow-glass backdrop-blur-xl md:flex-row">
        <aside className="max-h-52 shrink-0 overflow-y-auto border-b border-slate-200/70 p-3 md:max-h-[70svh] md:w-64 md:border-b-0 md:border-r">
          {mode === "questions" && (
            <>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-widest text-slate-500">
                Questions
              </h2>
              {questions.map((q) => (
                <button
                  key={q.question_code}
                  onClick={() => selectQuestion(q)}
                  className={`mb-1 block w-full rounded-xl px-3 py-2 text-left text-sm transition ${
                    selected?.question_code === q.question_code
                      ? "bg-brand-600 font-medium text-white shadow-sm shadow-brand-600/30"
                      : "hover:bg-slate-100"
                  }`}
                >
                  {q.question_code} ({q.difficulty})
                </button>
              ))}

              <Button
                size="sm"
                className="mt-4 w-full"
                onClick={handleCheckProgress}
                disabled={checkingProgress}
              >
                {checkingProgress ? "Checking..." : "How am I doing?"}
              </Button>

              {interventions !== null && (
                <div className="mt-3">
                  <InterventionPanel interventions={interventions} />
                </div>
              )}
            </>
          )}

          {mode === "mistakes" && (
            <>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-widest text-slate-500">
                Questions you got wrong
              </h2>
              {flaggedLoading && <p className="text-xs text-slate-400">Loading...</p>}
              {flaggedQuestions.map((f) => (
                <button
                  key={f.id}
                  onClick={() => selectFlagged(f)}
                  className={`mb-1 block w-full rounded-xl px-3 py-2 text-left text-sm transition ${
                    selectedFlagged?.id === f.id
                      ? "bg-brand-600 font-medium text-white shadow-sm shadow-brand-600/30"
                      : "hover:bg-slate-100"
                  }`}
                >
                  <span className="block font-medium">{f.topic}</span>
                  {f.sub_topic && <span className="block text-xs opacity-75">{f.sub_topic}</span>}
                </button>
              ))}
            </>
          )}
        </aside>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {mode === "questions" && questionsLoading && (
            <p className="text-slate-400">Loading questions...</p>
          )}
          {mode === "questions" && questionsError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm text-rose-700">Could not load questions: {questionsError}</p>
              <Button variant="danger" size="sm" className="mt-2" onClick={loadQuestions}>
                Retry
              </Button>
            </div>
          )}
          {mode === "questions" && !questionsLoading && !questionsError && !selected && (
            <p className="text-slate-400">No questions available.</p>
          )}

          {mode === "mistakes" && flaggedError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm text-rose-700">Could not load: {flaggedError}</p>
              <Button variant="danger" size="sm" className="mt-2" onClick={loadReviewQueue}>
                Retry
              </Button>
            </div>
          )}
          {mode === "mistakes" && !flaggedLoading && flaggedQuestions.length === 0 && (
            <p className="text-slate-400">No wrong answers to review right now.</p>
          )}

          {mode === "mistakes" && selectedFlagged && (
            <div className="mx-auto max-w-2xl">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                {selectedFlagged.topic}
                {selectedFlagged.sub_topic && (
                  <span className="text-slate-500"> — {selectedFlagged.sub_topic}</span>
                )}
              </h2>
              <p className="mt-2 text-slate-800">{selectedFlagged.question_text}</p>

              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm">
                <span className="font-medium text-rose-700">What you answered before: </span>
                <span className="text-rose-700">{selectedFlagged.submitted_answer}</span>
              </div>

              <div className="mt-4 flex gap-2">
                <input
                  className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-inner shadow-slate-900/5 transition focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-400/15"
                  placeholder="Your answer..."
                  value={flaggedAnswer}
                  onChange={(e) => setFlaggedAnswer(e.target.value)}
                />
                <Button
                  variant="success"
                  onClick={handleFlaggedSubmit}
                  disabled={flaggedActionLoading || !flaggedAnswer.trim()}
                >
                  Submit
                </Button>
              </div>

              {flaggedFeedback === "correct" && (
                <p className="mt-2 text-sm font-medium text-emerald-700">Correct! Nice work.</p>
              )}
              {flaggedFeedback === "incorrect" && (
                <p className="mt-2 text-sm font-medium text-rose-600">
                  Not quite — try again, or ask for a hint.
                </p>
              )}
              {flaggedError && (
                <p className="mt-2 text-sm font-medium text-rose-600">Error: {flaggedError}</p>
              )}

              <div className="mt-4 flex gap-2">
                <Button
                  variant="warning"
                  size="sm"
                  onClick={() => handleFlaggedGetHint(false)}
                  disabled={flaggedActionLoading || flaggedHasFinalSolution}
                >
                  Get Hint
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleFlaggedGetHint(true)}
                  disabled={flaggedActionLoading || flaggedHasFinalSolution}
                >
                  Show Full Solution
                </Button>
              </div>

              <HintPanel hints={flaggedHints} />
            </div>
          )}

          {mode === "questions" && selected && (
            <div className="mx-auto max-w-2xl">
              <p className="mb-2 text-xs text-slate-400">Practicing as: {studentId}</p>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                {selected.question_code}
              </h2>
              <p className="mt-2 text-slate-800">{selected.question_text}</p>

              <div className="mt-4 flex gap-2">
                <input
                  className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-inner shadow-slate-900/5 transition focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-400/15"
                  placeholder="Your answer..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
                <Button
                  variant="success"
                  onClick={handleSubmit}
                  disabled={loading || !answer.trim()}
                >
                  Submit
                </Button>
              </div>

              {feedback === "correct" && (
                <p className="mt-2 text-sm font-medium text-emerald-700">
                  Correct!{" "}
                  {hints.length === 0 ? "Solved independently." : "Solved with assistance."}
                </p>
              )}
              {feedback === "incorrect" && (
                <p className="mt-2 text-sm font-medium text-rose-600">
                  Not quite — try again, or ask for a hint.
                </p>
              )}
              {error && <p className="mt-2 text-sm font-medium text-rose-600">Error: {error}</p>}

              <div className="mt-4 flex gap-2">
                <Button
                  variant="warning"
                  size="sm"
                  onClick={() => handleGetHint(false)}
                  disabled={loading || hasFinalSolution}
                >
                  Get Hint
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleGetHint(true)}
                  disabled={loading || hasFinalSolution}
                >
                  Show Full Solution
                </Button>
              </div>

              <HintPanel hints={hints} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
