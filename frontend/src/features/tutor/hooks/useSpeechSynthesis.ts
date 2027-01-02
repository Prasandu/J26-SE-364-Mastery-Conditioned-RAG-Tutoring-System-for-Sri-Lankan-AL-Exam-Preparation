import { useEffect, useRef, useState } from "react";

import { startSpeech, type Speech } from "../services/speaker";
import type { Language } from "../types/tutor";

const MOUTH_MOVES_EVERY_MS = 50;

// One voice at a time on the whole page, whichever button started it.
let speaking: Speech | null = null;

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mouthOpenness, setMouthOpenness] = useState(0);
  const own = useRef<Speech | null>(null);
  const supported = "speechSynthesis" in window;

  useEffect(() => {
    // Chrome loads its voices when they are first asked for.
    if (supported) window.speechSynthesis.getVoices();
    return () => own.current?.stop();
  }, [supported]);

  /** Reads the text aloud. Ends with true when it is over, or false when there was no sound. */
  async function speak(text: string, language: Language): Promise<boolean> {
    if (!supported) return false;
    speaking?.stop();
    const speech = startSpeech(text, language);
    speaking = speech;
    own.current = speech;
    setIsSpeaking(true);
    const timer = setInterval(() => setMouthOpenness(speech.mouth()), MOUTH_MOVES_EVERY_MS);
    try {
      await speech.finished;
      return true;
    } catch {
      return false;
    } finally {
      clearInterval(timer);
      if (own.current === speech) {
        setMouthOpenness(0);
        setIsSpeaking(false);
      }
    }
  }

  function stop() {
    own.current?.stop();
  }

  return { supported, isSpeaking, mouthOpenness, speak, stop };
}
