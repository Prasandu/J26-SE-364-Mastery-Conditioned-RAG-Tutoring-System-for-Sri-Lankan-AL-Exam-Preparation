import { Button } from "@/components/Button";
import { TUTOR_QUESTION_LIMIT } from "@/lib/links";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Avatar } from "../components/tutor/Avatar";
import { ChatMessageItem } from "../components/tutor/ChatMessageItem";
import { MicIcon, SendIcon, StopIcon } from "../components/icons";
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
    <div className="flex h-[calc(100svh-8rem)] min-h-[30rem] flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-glass backdrop-blur-xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-white/70 px-5 py-3.5 backdrop-blur">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="glass-ball size-9 shrink-0" />
          <div>
            <h1 className="text-base font-semibold leading-tight text-slate-900">
              Chemistry Tutor
            </h1>
            <p className="text-xs text-slate-500">Grounded in the NIE syllabus, with sources</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm text-slate-700 shadow-sm transition has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
            <input
              checked={whiteboard}
              className="size-4 accent-brand-600"
              disabled={voiceConversation.active}
              onChange={(e) => setWhiteboard(e.target.checked)}
              type="checkbox"
            />
            {language === "si" ? "පුවරුව" : "Whiteboard"}
          </label>
          <div className="flex rounded-full border border-slate-200 bg-white p-0.5 shadow-sm">
            <button
              aria-pressed={language === "en"}
              onClick={() => setLanguage("en")}
              className={`rounded-full px-3.5 py-1 text-sm transition ${
                language === "en"
                  ? "bg-brand-600 font-medium text-white shadow"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              English
            </button>
            <button
              aria-pressed={language === "si"}
              onClick={() => setLanguage("si")}
              className={`rounded-full px-3.5 py-1 text-sm transition ${
                language === "si"
                  ? "bg-brand-600 font-medium text-white shadow"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              සිංහල
            </button>
          </div>
          <Button
            size="sm"
            variant={voiceConversation.active ? "danger" : "success"}
            onClick={() =>
              voiceConversation.active ? voiceConversation.stop() : voiceConversation.start()
            }
          >
            {voiceConversation.active ? <StopIcon /> : <MicIcon />}
            {voiceConversation.active ? "End Voice Chat" : "Start Voice Chat"}
          </Button>
        </div>
      </header>

      {voiceConversation.active && (
        <div className="border-b border-slate-200/70 bg-white/70 pb-3">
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
            <p className="pt-1 text-center text-xs text-rose-600">{voiceConversation.error}</p>
          )}
        </div>
      )}

      {planTopic ? (
        <p
          className="border-b border-brand-100 bg-brand-50/80 px-5 py-2 text-sm text-brand-900"
          role="note"
        >
          {language === "si" ? "ඔබේ අධ්‍යයන සැලැස්මෙන්: " : "From your study plan: "}
          <span className="font-semibold">{planTopic}</span>
          {learnerLevel
            ? language === "si"
              ? ` · පැහැදිලි කිරීම් ඔබේ මනින ලද ප්‍රවීණතාවයට (${learnerLevel}) ගැලපේ.`
              : ` · Explanations are pitched for your measured mastery (${learnerLevel}).`
            : null}
        </p>
      ) : null}

      <main className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 && (
          <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center py-6 text-center">
            <span aria-hidden="true" className="glass-ball animate-float size-20" />
            <p className="mt-7 text-lg font-medium text-slate-800">
              Ask a Chemistry question in English or Sinhala to get started.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <ChatMessageItem key={m.id} message={m} language={language} />
        ))}
        {loading && (
          <p className="flex w-fit items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm text-slate-500 shadow-sm">
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-1.5 animate-bounce rounded-full bg-brand-400" />
              <span className="size-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:0.3s]" />
            </span>
            Thinking...
          </p>
        )}
        {error && (
          <p className="w-fit rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            Error: {error}
          </p>
        )}
      </main>

      <footer className="border-t border-slate-200/70 bg-white/70 p-3 backdrop-blur sm:p-4">
        <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-3xl border border-slate-200 bg-white p-2 shadow-lg shadow-brand-900/5 transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-400/15">
          <textarea
            className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-sm focus:outline-none disabled:opacity-60"
            rows={2}
            placeholder={
              language === "en"
                ? "Ask a Chemistry question..."
                : "රසායන විද්‍යා ප්‍රශ්නයක් අසන්න..."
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
            <SendIcon />
          </Button>
        </div>
      </footer>
    </div>
  );
}
