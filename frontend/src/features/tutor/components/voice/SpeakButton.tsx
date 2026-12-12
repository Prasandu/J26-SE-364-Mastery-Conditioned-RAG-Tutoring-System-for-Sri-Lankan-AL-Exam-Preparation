import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import { SpeakerIcon, StopIcon } from "../icons";

interface SpeakButtonProps {
  text: string;
  language: "en" | "si";
}

export function SpeakButton({ text, language }: SpeakButtonProps) {
  const { supported, isSpeaking, speak, stop, hasVoiceFor } = useSpeechSynthesis();

  if (!supported) return null;

  const voiceAvailable = hasVoiceFor(language);

  return (
    <button
      type="button"
      onClick={() => (isSpeaking ? stop() : speak(text, language))}
      title={
        voiceAvailable || language === "si"
          ? isSpeaking
            ? "Stop"
            : "Listen"
          : "No English voice found on this device — will use default voice"
      }
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
        isSpeaking ? "bg-rose-100 text-rose-700" : "bg-brand-50 text-brand-600 hover:bg-brand-100"
      }`}
    >
      {isSpeaking ? <StopIcon className="size-3.5" /> : <SpeakerIcon className="size-3.5" />}
      {isSpeaking ? "Stop" : "Listen"}
    </button>
  );
}
