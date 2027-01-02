import { askTutor, type AskOptions } from "../services/tutorApi";
import type { AskResponse } from "../types/tutor";
import { useConversation } from "./useConversation";

/** The Chemistry chat. A follow-up such as "give an example" is about the earlier answers. */
export function useChat() {
  return useConversation<AskResponse, AskOptions>({
    send: ({ question, language, options, history }) =>
      askTutor(question, language, history.length > 0 ? { ...options, history } : options),
    isContext: (reply) => reply.grounded || reply.status === "not_in_books",
    maxHistory: 3, // MAX_HISTORY in services/tutor
  });
}
