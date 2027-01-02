import { authFetch } from "./apiClient";
import type { AnswerCheckResponse, HintResponse, QuestionSummary } from "../types/question";

import { API_BASE_URL } from "./config";

export async function listQuestions(): Promise<QuestionSummary[]> {
  const res = await fetch(`${API_BASE_URL}/api/v1/questions`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export async function requestHint(
  studentId: string,
  questionCode: string,
  requestedFullSolution: boolean,
): Promise<HintResponse> {
  const res = await authFetch(`${API_BASE_URL}/api/v1/questions/${questionCode}/hint`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      student_id: studentId,
      requested_full_solution: requestedFullSolution,
    }),
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export async function checkAnswer(
  studentId: string,
  questionCode: string,
  submittedAnswer: string,
  timeSeconds: number,
): Promise<AnswerCheckResponse> {
  const res = await authFetch(`${API_BASE_URL}/api/v1/questions/${questionCode}/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      student_id: studentId,
      submitted_answer: submittedAnswer,
      time_seconds: timeSeconds,
    }),
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}
