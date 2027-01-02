import type { Language } from "./tutor";

/** ConsultStatus in services/tutor. "help_lines" is a fixed message: the student may be in danger. */
export type ConsultStatus = "support" | "help_lines" | "unavailable";

export interface ConsultResponse {
  status: ConsultStatus;
  answer: string;
  /** Of the answer. A student who writes Sinhala gets Sinhala, also on the English page. */
  language: Language;
  /** Answers the student can press instead of typing. */
  short_answers: string[];
}
