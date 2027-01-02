export interface QuestionSummary {
  question_code: string;
  topic_id: string;
  unit: string;
  question_text: string;
  difficulty: string;
}

/** A catalogue misconception the server found in a wrong answer (never free AI text). */
export interface MisconceptionInfo {
  misconception_id: string;
  /** The gentle "It looks like you may have ..." line. */
  note: string;
  /** What the next hint focuses on. */
  tip: string;
}

export interface HintResponse {
  level: number;
  level_name: string;
  content: string;
  misconception?: MisconceptionInfo | null;
}

export interface AnswerCheckResponse {
  correct: boolean;
  independent_success: boolean;
  misconception?: MisconceptionInfo | null;
}
