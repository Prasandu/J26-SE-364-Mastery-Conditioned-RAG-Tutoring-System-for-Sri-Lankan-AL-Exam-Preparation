import { useEffect, useRef, useState } from "react";

import { startRecording, type Recording } from "../services/microphone";

/** One recording at a time: the student presses once to start and once more to stop. */
export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recording = useRef<Recording | null>(null);
  const starting = useRef(false);
  const onPage = useRef(true);

  // Leaving the page turns the microphone off.
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
      recording.current?.discard();
      recording.current = null;
    };
  }, []);

  async function start() {
    if (starting.current || recording.current) return;
    starting.current = true;
    setError(null);
    try {
      const started = await startRecording();
      if (!onPage.current) {
        started.discard();
        return;
      }
      recording.current = started;
      setIsRecording(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      starting.current = false;
    }
  }

  async function stop(): Promise<Blob | null> {
    const finishing = recording.current;
    recording.current = null;
    setIsRecording(false);
    return finishing ? finishing.finish() : null;
  }

  return { isRecording, error, start, stop };
}
