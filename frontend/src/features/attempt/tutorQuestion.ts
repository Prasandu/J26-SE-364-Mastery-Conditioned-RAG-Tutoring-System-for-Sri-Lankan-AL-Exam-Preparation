// What to ask the tutor about one question of a marked paper. No React in here.

import { TUTOR_QUESTION_LIMIT } from "@/lib/links";
import type { Answerable } from "@/lib/questions";

const OPENING = "I lost marks on this question. Please explain how to answer it.";

/**
 * The question in the student's paper, worded for the tutor, or null when the paper
 * holds no wording for it (a past paper shown only as a PDF).
 */
export function tutorQuestion(item: Answerable): string | null {
  const wording = item.question.text.trim();
  if (!wording) {
    return null;
  }

  const options = (item.question.options ?? []).map((option) => `(${option.label}) ${option.text}`);
  const asked = [...item.stem, `${item.label} ${wording}`, ...options].join("\n");
  return `${OPENING}\n\n${asked}`.slice(0, TUTOR_QUESTION_LIMIT);
}
