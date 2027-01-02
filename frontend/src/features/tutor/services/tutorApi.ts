import type { AskResponse, ChatTurn, Language, LearnerLevel } from "../types/tutor";
import { postJson, requestJson } from "./apiClient";

export interface AskOptions {
  /** Voice chat: a short spoken answer (never a whiteboard). */
  concise?: boolean;
  /** Also ask for a server-verified whiteboard (TUT-014). */
  whiteboard?: boolean;
  learnerLevel?: LearnerLevel;
  /** The turns before this one, at most 3, for a follow-up such as "give an example". */
  history?: ChatTurn[];
}

export function askTutor(
  question: string,
  language: Language,
  options: AskOptions = {},
): Promise<AskResponse> {
  const { concise = false, whiteboard = false, learnerLevel, history } = options;
  return requestJson(
    "/api/v1/tutor/ask",
    postJson({ question, language, concise, whiteboard, learner_level: learnerLevel, history }),
  );
}
