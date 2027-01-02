import type { ValidatedTeaching } from "./teaching";

export type Language = "en" | "si";
/** The student's planner (C3) mastery band; only changes how deep explanations go. */
export type LearnerLevel = "weak" | "developing" | "strong";

export interface Citation {
  document_title: string;
  unit: string | null;
  section: string | null;
  page_number: number | null;
}

/** A prerequisite the student is still weak in, recapped at the start of the answer. */
export interface PrerequisiteRecap {
  concept_id: string;
  name: string;
  unit: string;
  /** Estimated chance the student knows it, 0 to 1. */
  mastery: number;
}

/** How well the NIE books match a question (AnswerStatus in services/tutor). */
export type AnswerStatus =
  "exact" | "closest" | "not_in_books" | "not_chemistry" | "personal" | "unavailable";

export interface BookQuote {
  text: string;
  page: Citation;
}

export interface AskResponse {
  answer: string;
  status?: AnswerStatus;
  /** The pages the answer used. */
  citations: Citation[];
  /** True when the answer comes from the books. */
  grounded: boolean;
  /** The sentence that states the answer. The server found it on this page. */
  book_quote?: BookQuote | null;
  whiteboard?: ValidatedTeaching | null;
  prerequisite_recaps?: PrerequisiteRecap[];
}

/** An earlier question and its answer, sent along with a follow-up. */
export interface ChatTurn {
  question: string;
  answer: string;
}

/** One line of a talk. An answer keeps its own question and language. */
export type ConversationMessage<Reply> =
  | { from: "student"; text: string }
  | { from: "tutor"; question: string; language: Language; reply: Reply };

export type ChatMessage = ConversationMessage<AskResponse>;
