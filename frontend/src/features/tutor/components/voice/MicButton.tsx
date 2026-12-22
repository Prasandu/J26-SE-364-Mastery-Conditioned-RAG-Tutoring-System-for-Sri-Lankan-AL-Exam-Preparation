import { useState } from "react";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import { MicIcon, StopIcon } from "../icons";
import { transcribeAudio } from "../../services/voiceApi";

interface MicButtonProps {
  language: "en" | "si";
  onTranscribed: (text: string) => void;
  disabled?: boolean;
}

export function MicButton({ language, onTranscribed, disabled }: MicButtonProps) {
  const { isRecording, error, start, stop } = useAudioRecorder();
  const [transcribing, setTranscribing] = useState(false);

  async function handleClick() {
    if (isRecording) {
      const blob = await stop();
      if (!blob) return;
      setTranscribing(true);
      try {
        const text = await transcribeAudio(blob, language);
        onTranscribed(text);
      } catch {
        // surfaced via the error state below on next render is not ideal;
        // keep it simple for now and just leave the input unchanged.
      } finally {
        setTranscribing(false);
      }
    } else {
      start();
    }
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || transcribing}
        title={isRecording ? "Stop recording" : "Record a question"}
        className={`grid size-10 place-items-center rounded-full transition disabled:opacity-50 ${
          isRecording
            ? "animate-pulse bg-rose-600 text-white"
            : "bg-brand-50 text-brand-600 hover:bg-brand-100"
        }`}
      >
        {transcribing && "..."}
        {!transcribing &&
          (isRecording ? <StopIcon className="size-5" /> : <MicIcon className="size-5" />)}
      </button>
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </div>
  );
}
