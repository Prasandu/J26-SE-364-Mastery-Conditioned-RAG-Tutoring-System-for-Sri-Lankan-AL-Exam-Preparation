import { Button } from "@/components/Button";
import { TUTOR_QUESTION_LIMIT } from "@/lib/links";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Avatar } from "../components/tutor/Avatar";
import { ChatMessageItem } from "../components/tutor/ChatMessageItem";
import { MicButton } from "../components/voice/MicButton";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
import { useVoiceConversation } from "../hooks/useVoiceConversation";
import { askTutor } from "../services/tutorApi";
import type { ChatMessage, Language, LearnerLevel } from "../types/tutor";

const LEVELS: readonly string[] = ["weak", "developing", "strong"];
const isLearnerLevel = (value: string | null): value is LearnerLevel =>
  value !== null && LEVELS.includes(value);

export function TutorPage() {
  // Opened from a study-plan task (C3): the topic is shown as context, and a measured
  // mastery band (never self-reported coverage) only changes how deep explanations go.
  const [params] = useSearchParams();
  const planTopic = params.get("topic")?.slice(0, 120) || null;
  const levelParam = params.get("level");
  const learnerLevel = isLearnerLevel(levelParam) ? levelParam : undefined;
  const [whiteboard, setWhiteboard] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // Opened from a marked paper (C2): the question arrives typed in. The student
  // still reads it and presses Send themselves.
  const [input, setInput] = useState(() => params.get("ask")?.slice(0, TUTOR_QUESTION_LIMIT) ?? "");
  const [language, setLanguage] = useState<Language>("en");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const synth = useSpeechSynthesis();

  // Shared by the manual Send button and voice-chat mode. Returns the
  // assistant's answer text so voice mode can speak it aloud, or null on
  // failure so voice mode can recover instead of breaking the loop.
  // concise=true (voice mode only) asks the backend for a short,
  // spoken-style answer — faster to generate and shorter to listen to.
  async function sendQuestion(question: string, concise = false): Promise<string | null> {
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text: question };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setError(null);

    try {
      const response = await askTutor(question, language, {
        concise,
        whiteboard: whiteboard && !concise,
        learnerLevel,
      });
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: response.answer,
        citations: response.citations,
        grounded: response.grounded,
        whiteboard: response.whiteboard ?? null,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      return response.answer;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      return null;
    } finally {
      setLoading(false);
    }
  }

  const voiceConversation = useVoiceConversation({
    language,
    sendQuestion: (question) => sendQuestion(question, true),
    speak: synth.speak,
    stopSpeaking: synth.stop,
    isSpeaking: synth.isSpeaking,
  });

  async function handleSend() {
    const question = input.trim();
    if (!question || loading) return;
    setInput("");
    await sendQuestion(question);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <header className="flex items-center justify-between border-b bg-white px-4 py-3">
        <h1 className="text-lg font-semibold">Chemistry Tutor</h1>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1 text-sm text-slate-700">
            <input
              checked={whiteboard}
              disabled={voiceConversation.active}
              onChange={(e) => setWhiteboard(e.target.checked)}
              type="checkbox"
            />
            {language === "si" ? "පුවරුව" : "Whiteboard"}
          </label>
          <button
            onClick={() => setLanguage("en")}
            className={`rounded px-3 py-1 text-sm ${
              language === "en" ? "bg-brand-800 text-white" : "bg-slate-200 text-slate-700"
            }`}
          >
            English
          </button>
          <button
            onClick={() => setLanguage("si")}
            className={`rounded px-3 py-1 text-sm ${
              language === "si" ? "bg-brand-800 text-white" : "bg-slate-200 text-slate-700"
            }`}
          >
            සිංහල
          </button>
          <button
            onClick={() =>
              voiceConversation.active ? voiceConversation.stop() : voiceConversation.start()
            }
            className={`rounded px-3 py-1 text-sm ${
              voiceConversation.active ? "bg-red-600 text-white" : "bg-emerald-600 text-white"
            }`}
          >
            {voiceConversation.active ? "⏹ End Voice Chat" : "🎙️ Start Voice Chat"}
          </button>
        </div>
      </header>

      {voiceConversation.active && (
        <div className="border-b bg-white pb-3">
          <Avatar phase={voiceConversation.phase} mouthOpenness={synth.mouthOpenness} />
          <div className="flex justify-center gap-2">
            {voiceConversation.phase === "paused" ? (
              <Button variant="success" size="sm" onClick={voiceConversation.resume}>
                ▶ Resume
              </Button>
            ) : (
              <Button
                variant="warning"
                size="sm"
                onClick={voiceConversation.pause}
                disabled={voiceConversation.phase === "thinking"}
                title={
                  voiceConversation.phase === "listening"
                    ? "Discard what's being recorded and pause"
                    : "Pause"
                }
              >
                ⏸ Pause
              </Button>
            )}
          </div>
          {voiceConversation.error && (
            <p className="pt-1 text-center text-xs text-red-600">{voiceConversation.error}</p>
          )}
        </div>
      )}

      {planTopic ? (
        <p className="border-b bg-brand-50 px-4 py-2 text-sm text-brand-900" role="note">
          {language === "si" ? "ඔබේ අධ්‍යයන සැලැස්මෙන්: " : "From your study plan: "}
          <span className="font-semibold">{planTopic}</span>
          {learnerLevel
            ? language === "si"
              ? ` · පැහැදිලි කිරීම් ඔබේ මනින ලද ප්‍රවීණතාවයට (${learnerLevel}) ගැලපේ.`
              : ` · Explanations are pitched for your measured mastery (${learnerLevel}).`
            : null}
        </p>
      ) : null}

      <main className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-slate-400 mt-10">
            Ask a Chemistry question in English or Sinhala to get started.
          </p>
        )}
        {messages.map((m) => (
          <ChatMessageItem key={m.id} message={m} language={language} />
        ))}
        {loading && <p className="text-sm text-slate-400">Thinking...</p>}
        {error && <p className="text-sm text-red-600">Error: {error}</p>}
      </main>

      <footer className="border-t bg-white p-3">
        <div className="flex gap-2">
          <textarea
            className="flex-1 resize-none rounded border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
            rows={2}
            placeholder={
              language === "en" ? "Ask a Chemistry question..." : "රසායන විද්‍යා ප්‍රශ්නයක් අසන්න..."
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={voiceConversation.active}
          />
          <MicButton
            language={language}
            disabled={loading || voiceConversation.active}
            onTranscribed={(text) => setInput((prev) => (prev ? `${prev} ${text}` : text))}
          />
          <Button
            onClick={handleSend}
            disabled={loading || !input.trim() || voiceConversation.active}
          >
            Send
          </Button>
        </div>
      </footer>
    </div>
  );
}
