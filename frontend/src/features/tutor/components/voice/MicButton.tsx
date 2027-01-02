import { useState } from "react";

import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import { transcribeAudio } from "../../services/voiceApi";
import type { Language } from "../../types/tutor";
import { MicIcon, StopIcon } from "../icons";

interface MicButtonProps {
  language: Language;
  onTranscribed: (text: string) => void;
  disabled?: boolean;
}

/**
 * Press to speak, and press again to get the words. Put it in a row that wraps: a problem
 * is shown on a line of its own under the row.
 */
export function MicButton({ language, onTranscribed, disabled }: MicButtonProps) {
  const { isRecording, error, start, stop } = useAudioRecorder();
  const [transcribing, setTranscribing] = useState(false);
  const [failure, setFailure] = useState("");
  const name = isRecording ? "Stop recording" : "Record a question";
  const problem = error ?? failure;

  async function finish() {
    const clip = await stop();
    if (!clip) return;
    setTranscribing(true);
    try {
      const text = await transcribeAudio(clip, language);
      if (text) onTranscribed(text);
      else setFailure("Could not hear that. Please try again.");
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setTranscribing(false);
    }
  }

  function handleClick() {
    setFailure("");
    void (isRecording ? finish() : start());
  }

  return (
    <>
      <button
        aria-label={name}
        className={`grid size-10 shrink-0 place-items-center rounded-full transition disabled:opacity-50 ${
          isRecording
            ? "animate-pulse bg-rose-600 text-white"
            : "bg-brand-50 text-brand-600 hover:bg-brand-100"
        }`}
        disabled={(disabled && !isRecording) || transcribing}
        onClick={handleClick}
        title={name}
        type="button"
      >
        {transcribing ? "..." : null}
        {!transcribing && isRecording ? <StopIcon className="size-5" /> : null}
        {!transcribing && !isRecording ? <MicIcon className="size-5" /> : null}
      </button>
      {problem ? (
        <p className="order-last basis-full px-2 text-xs text-rose-600" role="alert">
          {problem}
        </p>
      ) : null}
    </>
  );
}
