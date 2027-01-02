import type { Language } from "../types/tutor";
import { postJson, request, requestJson } from "./apiClient";

/** The words in a recording. Empty when there are none. */
export async function transcribeAudio(audio: Blob, language: Language): Promise<string> {
  const form = new FormData();
  form.append("audio", audio, "recording.webm");
  form.append("language", language);
  const { text } = await requestJson<{ text: string }>("/api/v1/voice/transcribe", {
    method: "POST",
    body: form,
  });
  return text.trim();
}

/** Sinhala speech as a sound file. Few browsers have a Sinhala voice of their own. */
export async function synthesizeSinhalaSpeech(text: string): Promise<Blob> {
  return (await request("/api/v1/voice/synthesize", postJson({ text }))).blob();
}
