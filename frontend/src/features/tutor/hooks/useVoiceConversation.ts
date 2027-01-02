import { useEffect, useRef, useState } from "react";

import { listen } from "../services/microphone";
import { transcribeAudio } from "../services/voiceApi";
import type { Language } from "../types/tutor";
import { useSpeechSynthesis } from "./useSpeechSynthesis";

export type VoicePhase = "listening" | "thinking" | "speaking" | "paused";

// A cough or a closing door is not a question, so it listens once more.
const LISTENING_TRIES = 2;

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const NOTES = {
  en: {
    noSpeech: "I did not hear you. Press Resume and speak a little louder.",
    unclear: "I could not make out the words. Press Resume and say it again.",
    noAnswer: "There is no answer to read. See the message in the chat, then press Resume.",
    noVoice: "This answer could not be read aloud. Read it in the chat, then press Resume.",
  },
  si: {
    noSpeech: "ඔබේ හඬ ඇසුණේ නැත. Resume ඔබා තව ටිකක් හයියෙන් කතා කරන්න.",
    unclear: "වචන පැහැදිලි නැත. Resume ඔබා නැවත කියන්න.",
    noAnswer: "කියවීමට පිළිතුරක් නැත. Chat එකේ ඇති පණිවිඩය බලා Resume ඔබන්න.",
    noVoice: "මෙම පිළිතුර හඬින් කියවිය නොහැකි විය. Chat එකෙන් එය කියවා Resume ඔබන්න.",
  },
} as const;

interface VoiceConversationOptions {
  language: Language;
  /** Puts a question in the chat. Gives back the answer, or null when there is none. */
  ask: (question: string) => Promise<string | null>;
}

/**
 * Talking with the tutor: listen, answer aloud, listen again. It starts by itself and goes
 * on until the student pauses it or the component is taken off the page. Any problem pauses
 * it with a note, so it never goes on recording or calling the AI on its own.
 */
export function useVoiceConversation({ language, ask }: VoiceConversationOptions) {
  const [phase, setPhase] = useState<VoicePhase>("listening");
  const [note, setNote] = useState("");
  const { speak, stop: stopSpeaking, mouthOpenness } = useSpeechSynthesis();
  const conversation = useRef(new AbortController());
  // The conversation outlives many renders, so it reads the newest of these each time.
  const latest = useRef({ language, ask, speak });
  useEffect(() => {
    latest.current = { language, ask, speak };
  });

  function end() {
    conversation.current.abort();
    stopSpeaking();
  }

  function pause(why = "") {
    end();
    setPhase("paused");
    setNote(why);
  }

  async function hearQuestion(signal: AbortSignal): Promise<string> {
    for (let tries = 0; tries < LISTENING_TRIES; tries += 1) {
      setPhase("listening");
      const clip = await listen(signal);
      if (signal.aborted) return "";
      if (!clip) throw new Error(NOTES[latest.current.language].noSpeech);
      setPhase("thinking");
      const question = await transcribeAudio(clip, latest.current.language);
      if (question || signal.aborted) return question;
    }
    throw new Error(NOTES[latest.current.language].unclear);
  }

  /** One question and its answer. Fails, in words for the student, when it cannot go on. */
  async function takeTurn(signal: AbortSignal) {
    const question = await hearQuestion(signal);
    if (signal.aborted) return;
    const answer = await latest.current.ask(question);
    if (signal.aborted) return;
    const notes = NOTES[latest.current.language];
    if (answer === null) throw new Error(notes.noAnswer);
    setPhase("speaking");
    if (!(await latest.current.speak(answer, latest.current.language))) {
      throw new Error(notes.noVoice);
    }
  }

  async function resume() {
    conversation.current.abort();
    conversation.current = new AbortController();
    const { signal } = conversation.current;
    setNote("");
    try {
      while (!signal.aborted) await takeTurn(signal);
    } catch (problem) {
      if (!signal.aborted) pause(problem instanceof Error ? problem.message : String(problem));
    }
  }

  useEffect(() => {
    void resume();
    return end;
    // Once, when the voice chat opens. Everything that changes is read from `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { phase, note, mouthOpenness, pause: () => pause(), resume: () => void resume() };
}
