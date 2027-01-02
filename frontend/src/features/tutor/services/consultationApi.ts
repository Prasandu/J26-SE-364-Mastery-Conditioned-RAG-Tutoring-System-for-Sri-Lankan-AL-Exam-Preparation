import type { ConsultResponse } from "../types/consultation";
import type { ChatTurn, Language } from "../types/tutor";
import { postJson, requestJson } from "./apiClient";

/** One message of a personal talk. The server does not save it. */
export function consult(
  message: string,
  language: Language,
  history: ChatTurn[],
): Promise<ConsultResponse> {
  return requestJson("/api/v1/consultation/chat", postJson({ message, language, history }));
}
