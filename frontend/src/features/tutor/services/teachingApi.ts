import type { Solution } from "../types/solution";
import type { Language } from "../types/tutor";
import { postJson, requestJson } from "./apiClient";

// The server refuses a longer question (MAX_PROBLEM_LENGTH in app/api/teaching.py).
export const MAX_QUESTION_LENGTH = 2000;

/** Any Chemistry question, solved in small steps the server has checked. */
export function solveQuestion(question: string, language: Language): Promise<Solution> {
  return requestJson("/api/v1/teaching/solve", postJson({ question, language }));
}

/** The question in a photo as text. Empty when the photo shows no question. */
export async function readQuestionPhoto(photo: File): Promise<string> {
  const form = new FormData();
  form.append("photo", photo);
  const read = await requestJson<{ text: string }>("/api/v1/teaching/read-photo", {
    method: "POST",
    body: form,
  });
  return read.text;
}
