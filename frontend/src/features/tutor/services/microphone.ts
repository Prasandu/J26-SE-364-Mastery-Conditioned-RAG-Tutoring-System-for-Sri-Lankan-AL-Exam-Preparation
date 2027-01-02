// The microphone: record until the student presses stop, or until they stop speaking.

import { loudness } from "./loudness";

// Silence has to last this long, so a breath in the middle of a sentence does not end it.
const SILENCE_MS = 1200;
// Louder than this is speech. Quieter is the room.
const SPEECH_LOUDNESS = 0.04;
const MAX_QUESTION_MS = 20_000;
const CHECK_EVERY_MS = 50;

/** A recording in progress. Either way of ending it turns the microphone off. */
export interface Recording {
  stream: MediaStream;
  finish: () => Promise<Blob>;
  discard: () => void;
}

/** Turns the microphone on. Fails, in words for the student, when it cannot. */
export async function startRecording(): Promise<Recording> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    throw new Error("The microphone is blocked or missing. Allow it in the browser and try again.");
  }
  const recorder = new MediaRecorder(stream);
  const pieces: Blob[] = [];
  recorder.ondataavailable = (event) => pieces.push(event.data);
  const turnOff = () => stream.getTracks().forEach((track) => track.stop());
  recorder.start();

  return {
    stream,
    finish: async () => {
      // It has already stopped when the microphone was unplugged.
      if (recorder.state !== "inactive") {
        await new Promise((resolve) => {
          recorder.onstop = resolve;
          recorder.stop();
        });
      }
      turnOff();
      return new Blob(pieces, { type: "audio/webm" });
    },
    discard: () => {
      if (recorder.state !== "inactive") recorder.stop();
      turnOff();
    },
  };
}

/** True once the student has spoken and gone quiet. False when nobody spoke. */
async function speechEnded(stream: MediaStream, signal: AbortSignal): Promise<boolean> {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const startedAt = performance.now();
  let heardAt: number | null = null;

  await new Promise<void>((resolve) => {
    const timer = setInterval(() => {
      const now = performance.now();
      if (loudness(analyser) >= SPEECH_LOUDNESS) heardAt = now;
      const quiet = heardAt !== null && now - heardAt >= SILENCE_MS;
      if (signal.aborted || quiet || now - startedAt >= MAX_QUESTION_MS) {
        clearInterval(timer);
        resolve();
      }
    }, CHECK_EVERY_MS);
  });
  void context.close();
  return heardAt !== null;
}

/** One spoken question. Null when nobody spoke, or when `signal` ended it. */
export async function listen(signal: AbortSignal): Promise<Blob | null> {
  const recording = await startRecording();
  try {
    const spoke = await speechEnded(recording.stream, signal);
    return spoke && !signal.aborted ? await recording.finish() : null;
  } finally {
    recording.discard();
  }
}
