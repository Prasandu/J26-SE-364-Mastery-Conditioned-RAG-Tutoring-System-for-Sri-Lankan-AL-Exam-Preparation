import { useRef, useState } from "react";

import type { ChatTurn, ConversationMessage, Language } from "../types/tutor";

interface Reply {
  answer: string;
  status?: string;
}

interface Asked<Options> {
  question: string;
  language: Language;
  options: Options;
  history: ChatTurn[];
}

interface ConversationRules<R extends Reply, Options> {
  send: (asked: Asked<Options>) => Promise<R>;
  /** Whether a later question may be about this reply. */
  isContext: (reply: R) => boolean;
  /** How many earlier turns the server reads at most. */
  maxHistory: number;
}

/** Questions and answers on one page. Nothing is saved: it ends when the student leaves. */
export function useConversation<R extends Reply, Options>({
  send,
  isContext,
  maxHistory,
}: ConversationRules<R, Options>) {
  const [messages, setMessages] = useState<ConversationMessage<R>[]>([]);
  const [waiting, setWaiting] = useState(false);
  // The last question, when it got no answer: why, and what to send to try it again.
  const [failed, setFailed] = useState<(Asked<Options> & { problem: string }) | null>(null);
  // A new object for each talk, so an answer that comes too late is not put in the next one.
  const talk = useRef({});

  async function getAnswer(asked: Asked<Options>): Promise<string | null> {
    const { question, language } = asked;
    const askedIn = talk.current;
    setWaiting(true);
    setFailed(null);
    try {
      const reply = await send(asked);
      if (reply.status === "unavailable") throw new Error(reply.answer);
      if (talk.current !== askedIn) return null;
      setMessages((earlier) => [...earlier, { from: "tutor", question, language, reply }]);
      return reply.answer;
    } catch (cause) {
      const problem = cause instanceof Error ? cause.message : String(cause);
      if (talk.current === askedIn) setFailed({ ...asked, problem });
      return null;
    } finally {
      if (talk.current === askedIn) setWaiting(false);
    }
  }

  /** Puts a question in the talk. Gives back the answer, or null when there is none. */
  function ask(question: string, language: Language, options: Options): Promise<string | null> {
    const history = messages
      .filter((message) => message.from === "tutor")
      .filter(({ reply }) => isContext(reply))
      .slice(-maxHistory)
      .map((turn) => ({ question: turn.question, answer: turn.reply.answer }));
    setMessages((earlier) => [...earlier, { from: "student", text: question }]);
    return getAnswer({ question, language, options, history });
  }

  function retry() {
    if (failed) void getAnswer(failed);
  }

  function startNew() {
    talk.current = {};
    setMessages([]);
    setWaiting(false);
    setFailed(null);
  }

  return { messages, waiting, problem: failed?.problem ?? "", ask, retry, startNew };
}
