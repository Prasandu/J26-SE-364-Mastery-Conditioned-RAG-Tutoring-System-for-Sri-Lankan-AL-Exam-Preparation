import type {
  CheckResponse,
  ExplainResponse,
  ImportResult,
  PapersState,
  ReviewHint,
  WrongAnswer,
} from "../types/practice";
import { postJson, requestJson } from "./apiClient";

export const MAX_NEW_ANSWER_LENGTH = 3000; // the same limit as services/tutor

const PRACTICE = "/api/v1/practice";

/** Brings the wrong answers of the student's marked papers into the tutor. */
export function importWrongAnswers(): Promise<ImportResult> {
  return requestJson(`${PRACTICE}/import`, { method: "POST" });
}

/** Only then may a page with no wrong answers say that there are none. */
export function allPapersRead(papers: PapersState): papers is ImportResult {
  return typeof papers !== "string" && papers.not_read === 0;
}

export function getWrongAnswers(): Promise<WrongAnswer[]> {
  return requestJson(`${PRACTICE}/wrong-answers`);
}

export function checkNewAnswer(id: number, answer: string): Promise<CheckResponse> {
  return requestJson(
    `${PRACTICE}/flagged-questions/${id}/check`,
    postJson({ submitted_answer: answer }),
  );
}

export function getHint(id: number): Promise<ReviewHint> {
  return requestJson(`${PRACTICE}/flagged-questions/${id}/hint`, { method: "POST" });
}

/** The full solution. The server solves it once and saves it. */
export function explainQuestion(id: number): Promise<ExplainResponse> {
  return requestJson(`${PRACTICE}/flagged-questions/${id}/explain`, { method: "POST" });
}
