// Reading an answer aloud, with a voice of the browser or with the server's Sinhala voice.

import type { Language } from "../types/tutor";
import { loudness } from "./loudness";
import { synthesizeSinhalaSpeech } from "./voiceApi";

// The server refuses a longer text (MAX_SYNTHESIZE_TEXT_LENGTH in services/tutor).
const MAX_SERVER_TEXT = 2000;
const DEFAULT_ACCENT: Record<Language, string> = { en: "en-US", si: "si-LK" };
// How much of its opening the mouth keeps from one look to the next.
const MOUTH_CLOSING = 0.55;
// Speech is quiet on a scale from 0 to 1, so it is made larger to move the mouth.
const MOUTH_GAIN = 6;

/** Speech in progress. */
export interface Speech {
  /** Ends when all of it was read, or when it was stopped. Fails when there is no sound. */
  finished: Promise<void>;
  /** How open a mouth saying this is right now, from 0 to 1. */
  mouth: () => number;
  stop: () => void;
}

// Chrome forgets the "end" of a sentence that nothing refers to any more.
let waitingSentences: SpeechSynthesisUtterance[] = [];

function findVoice(language: Language): SpeechSynthesisVoice | undefined {
  return window.speechSynthesis
    .getVoices()
    .find((voice) => voice.lang.toLowerCase().startsWith(language));
}

function speakWithBrowser(text: string, language: Language): Speech {
  const voice = findVoice(language);
  let opening = 0;
  // One sentence at a time, because some voices stop halfway through a long text.
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((sentence) => {
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.lang = voice?.lang ?? DEFAULT_ACCENT[language];
    if (voice) utterance.voice = voice;
    // The browser does not share the sound itself, so the mouth opens at each word.
    utterance.onboundary = () => {
      opening = 1;
    };
    return utterance;
  });
  waitingSentences = sentences;

  let end = () => {};
  const finished = new Promise<void>((resolve, reject) => {
    end = resolve;
    for (const [index, sentence] of sentences.entries()) {
      if (index === sentences.length - 1) sentence.onend = () => resolve();
      sentence.onerror = () => reject(new Error("the browser could not read this aloud"));
    }
  });
  window.speechSynthesis.cancel();
  for (const sentence of waitingSentences) window.speechSynthesis.speak(sentence);

  return {
    finished,
    mouth: () => {
      opening *= MOUTH_CLOSING;
      return opening;
    },
    stop: () => {
      end();
      window.speechSynthesis.cancel();
    },
  };
}

function speakWithServer(text: string): Speech {
  const stopped = new AbortController();
  let analyser: AnalyserNode | null = null;

  async function play() {
    const sound = await synthesizeSinhalaSpeech(text.slice(0, MAX_SERVER_TEXT));
    if (stopped.signal.aborted) return; // while the server was still making the sound
    const url = URL.createObjectURL(sound);
    const audio = new Audio(url);
    const context = new AudioContext();
    analyser = context.createAnalyser();
    context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
    try {
      await new Promise<void>((resolve, reject) => {
        audio.onended = () => resolve();
        stopped.signal.addEventListener("abort", () => resolve());
        audio.play().catch(reject);
      });
    } finally {
      audio.pause();
      void context.close();
      URL.revokeObjectURL(url);
    }
  }

  return {
    finished: play(),
    mouth: () => (analyser ? Math.min(1, loudness(analyser) * MOUTH_GAIN) : 0),
    stop: () => stopped.abort(),
  };
}

/** Starts reading a text aloud, without the marks that only matter on the screen. */
export function startSpeech(text: string, language: Language): Speech {
  const words = text.replace(/\*\*|^[-*] /gm, "").trim();
  const serverVoice = language === "si" && !findVoice("si");
  return serverVoice ? speakWithServer(words) : speakWithBrowser(words, language);
}
