import { Button } from "@/components/Button";

import { useVoiceConversation } from "../../hooks/useVoiceConversation";
import type { Language } from "../../types/tutor";
import { Avatar } from "../tutor/Avatar";

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const PRIVACY = {
  en: "An AI service turns your voice into text. The recording is not saved.",
  si: "ඔබේ හඬ AI සේවාවක් මගින් පෙළ බවට හරවයි. පටිගත කිරීම save කරන්නේ නැත.",
} as const;

interface VoicePanelProps {
  language: Language;
  /** Puts a question in the chat. Gives back the answer, or null when there is none. */
  ask: (question: string) => Promise<string | null>;
}

/** The voice chat. It runs while it is on the page: taking it off turns the microphone off. */
export function VoicePanel({ language, ask }: VoicePanelProps) {
  const { phase, note, mouthOpenness, pause, resume } = useVoiceConversation({ language, ask });
  return (
    <div className="space-y-2 border-b border-slate-200/70 bg-white/70 px-4 pb-3 text-center">
      <Avatar language={language} mouthOpenness={mouthOpenness} phase={phase} />
      {phase === "paused" ? (
        <Button onClick={resume} size="sm" variant="success">
          ▶ Resume
        </Button>
      ) : (
        <Button onClick={pause} size="sm" variant="warning">
          ⏸ Pause
        </Button>
      )}
      {note ? (
        <p className="text-sm text-amber-800" role="status">
          {note}
        </p>
      ) : null}
      <p className="text-xs text-slate-500">{PRIVACY[language]}</p>
    </div>
  );
}
