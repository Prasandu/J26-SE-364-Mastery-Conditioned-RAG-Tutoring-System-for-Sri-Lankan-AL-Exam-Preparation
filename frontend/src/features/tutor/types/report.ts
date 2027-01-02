import type { AnswerOption } from "./practice";
import type { Solution } from "./solution";

/** One question the student got wrong, with the right answer and how to get it. */
export interface ReportItem {
  /** The Review mistakes question, or null for one of the practice questions. */
  flagged_question_id: number | null;
  paper: string | null;
  topic: string;
  sub_topic: string | null;
  question_text: string;
  options: AnswerOption[];
  your_answers: string[];
  right_answer: string | null;
  /** Null until the student asks for it. */
  solution: Solution | null;
  /** A teacher's own steps. Practice questions only. */
  written_steps: string | null;
  /** Answered right since. */
  done: boolean;
}

export interface TopicCount {
  topic: string;
  wrong: number;
  done: number;
}

/** A catalogue misconception found in the student's wrong answers. */
export interface MisconceptionSummary {
  misconception_id: string;
  note: string;
  tip: string;
  /** How many wrong answers showed it. */
  times: number;
}

export interface WivaranaReport {
  generated_at: string;
  /** Still to do first. */
  items: ReportItem[];
  /** The topic with the most left to do first. */
  topics: TopicCount[];
  /** Empty unless they are turned on for students. */
  misconceptions: MisconceptionSummary[];
}
