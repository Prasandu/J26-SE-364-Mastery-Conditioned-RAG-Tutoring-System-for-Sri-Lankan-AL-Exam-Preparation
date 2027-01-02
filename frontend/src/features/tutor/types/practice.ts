import type { HintResponse, MisconceptionInfo } from "./question";
import type { Solution } from "./solution";

export interface AnswerOption {
  label: string;
  /** Empty when the paper has no text for its options. */
  text: string;
}

/** A question the student got wrong (WrongAnswerOut in services/tutor). */
export interface WrongAnswer {
  id: number;
  paper: string | null;
  topic: string;
  sub_topic: string | null;
  question_text: string;
  options: AnswerOption[];
  /** Answered in sentences, so the AI checks a new answer. */
  written: boolean;
  submitted_answer: string;
  /** Null until the question is done, so that the list does not give it away. */
  correct_answer: string | null;
  status: "pending" | "reviewed";
}

/** What came in from the student's marked papers. */
export interface ImportResult {
  added: number;
  /** Wrong answers from papers that are only a PDF, or answers that are only a drawing. */
  cannot_show: number;
  /** Wrong answers whose paper could not be read this time. */
  not_read: number;
}

/** Where the reading of the marked papers is. */
export type PapersState = ImportResult | "reading" | "failed";

export interface ExplainResponse {
  solution: Solution;
  /** Also when it could not be solved. */
  correct_answer: string | null;
  /** The same question after this. */
  question: WrongAnswer;
}

export interface CheckResponse {
  /** Null when the answer could not be checked. */
  correct: boolean | null;
  /** For a written question: how many of the missed marking points the new answer makes. */
  points_found: number | null;
  points_total: number | null;
  /** The same question after this answer. */
  question: WrongAnswer;
  misconception: MisconceptionInfo | null;
}

export interface ReviewHint extends HintResponse {
  /** False: this was the last one, and only the full solution is left. */
  more: boolean;
  /** "no_context" and "unavailable" mean no hint was given: content is a message to show. */
  status: "passed" | "rewritten" | "fallback" | "no_context" | "unavailable";
}
