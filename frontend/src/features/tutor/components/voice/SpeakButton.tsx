import { useState } from "react";

import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import type { Language } from "../../types/tutor";
import { SpeakerIcon, StopIcon } from "../icons";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: { listen: "Listen", stop: "Stop", noSound: "It could not be read aloud." },
  si: { listen: "අසන්න", stop: "නවත්වන්න", noSound: "හඬින් කියවිය නොහැකි විය." },
} as const;

/** Reads an answer aloud. */
export function SpeakButton({ text, language }: { text: string; language: Language }) {
  const { supported, isSpeaking, speak, stop } = useSpeechSynthesis();
  const [silent, setSilent] = useState(false);
  const labels = LABELS[language];

  if (!supported) return null;

  async function handleClick() {
    setSilent(false);
    if (isSpeaking) stop();
    else setSilent(!(await speak(text, language)));
  }

  return (
    <>
      <button
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
          isSpeaking ? "bg-rose-100 text-rose-700" : "bg-brand-50 text-brand-600 hover:bg-brand-100"
        }`}
        onClick={handleClick}
        type="button"
      >
        {isSpeaking ? <StopIcon className="size-3.5" /> : <SpeakerIcon className="size-3.5" />}
        {isSpeaking ? labels.stop : labels.listen}
      </button>
      {silent ? (
        <span className="text-xs text-rose-600" role="alert">
          {labels.noSound}
        </span>
      ) : null}
    </>
  );
}
