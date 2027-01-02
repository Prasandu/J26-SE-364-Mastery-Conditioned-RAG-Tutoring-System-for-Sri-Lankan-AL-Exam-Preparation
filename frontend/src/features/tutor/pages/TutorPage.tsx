import { Button } from "@/components/Button";
import { TUTOR_QUESTION_LIMIT } from "@/lib/links";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { MicIcon, StopIcon } from "../components/icons";
import { LanguageSwitch } from "../components/LanguageSwitch";
import { ChatInput } from "../components/tutor/ChatInput";
import { ChatLog } from "../components/tutor/ChatLog";
import { VoicePanel } from "../components/voice/VoicePanel";
import { useChat } from "../hooks/useChat";
import type { Language, LearnerLevel } from "../types/tutor";

const LEVELS: readonly string[] = ["weak", "developing", "strong"];
const isLearnerLevel = (value: string | null): value is LearnerLevel =>
  value !== null && LEVELS.includes(value);

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: {
    about: "Answers from the NIE books, with the page to check",
    placeholder: "Ask a Chemistry question...",
    newChat: "New chat",
    whiteboard: "Whiteboard",
    startVoice: "Start Voice Chat",
    endVoice: "End Voice Chat",
    fromPlan: "From your study plan: ",
    level: "Explanations are pitched for your measured mastery",
    aiNote: "An AI writes these answers from the NIE books. Check the page before you learn one.",
  },
  si: {
    about: "NIE පොත්වලින් පිළිතුරු, බලා තහවුරු කරගත යුතු පිටුව සමඟ",
    placeholder: "රසායන විද්‍යා ප්‍රශ්නයක් අසන්න...",
    newChat: "නව සංවාදයක්",
    whiteboard: "පුවරුව",
    startVoice: "හඬින් කතා කරන්න",
    endVoice: "හඬ සංවාදය නවත්වන්න",
    fromPlan: "ඔබේ අධ්‍යයන සැලැස්මෙන්: ",
    level: "පැහැදිලි කිරීම් ඔබේ මනින ලද ප්‍රවීණතාවයට ගැලපේ",
    aiNote:
      "මෙම පිළිතුරු NIE පොත් ඇසුරින් ලියන්නේ AI මගිනි. පාඩම් කිරීමට පෙර පිටුව බලා තහවුරු කරගන්න.",
  },
} as const;

/** Chat: ask about the syllabus by typing or speaking, and get the answer from the books. */
export function TutorPage() {
  // Opened from a study-plan task (C3): the topic is shown as context, and a measured
  // mastery band (never self-reported coverage) only changes how deep explanations go.
  const [params] = useSearchParams();
  const planTopic = params.get("topic")?.slice(0, 120) || null;
  const levelParam = params.get("level");
  const learnerLevel = isLearnerLevel(levelParam) ? levelParam : undefined;
  // Opened from a marked paper (C2): the question arrives typed in. The student
  // still reads it and presses Send themselves.
  const [input, setInput] = useState(() => params.get("ask")?.slice(0, TUTOR_QUESTION_LIMIT) ?? "");
  const [language, setLanguage] = useState<Language>("en");
  const [whiteboard, setWhiteboard] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const chat = useChat();
  const labels = LABELS[language];

  const askInText = (question: string) =>
    chat.ask(question, language, { concise: false, whiteboard, learnerLevel });
  const askAloud = (question: string) =>
    chat.ask(question, language, { concise: true, whiteboard: false, learnerLevel });

  function send() {
    const question = input.trim();
    if (!question || chat.waiting) return;
    setInput("");
    void askInText(question);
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
            <p className="text-xs text-slate-500">{labels.about}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {chat.messages.length > 0 ? (
            <Button onClick={chat.startNew} size="sm" variant="ghost">
              {labels.newChat}
            </Button>
          ) : null}
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm text-slate-700 shadow-sm transition has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
            <input
              checked={whiteboard}
              className="size-4 accent-brand-600"
              disabled={voiceOn}
              onChange={(event) => setWhiteboard(event.target.checked)}
              type="checkbox"
            />
            {labels.whiteboard}
          </label>
          <LanguageSwitch language={language} onChange={setLanguage} />
          <Button
            onClick={() => setVoiceOn(!voiceOn)}
            size="sm"
            variant={voiceOn ? "danger" : "success"}
          >
            {voiceOn ? <StopIcon /> : <MicIcon />}
            {voiceOn ? labels.endVoice : labels.startVoice}
          </Button>
        </div>
      </header>

      {voiceOn ? <VoicePanel ask={askAloud} language={language} /> : null}

      {planTopic ? (
        <p
          className="border-b border-brand-100 bg-brand-50/80 px-5 py-2 text-sm text-brand-900"
          role="note"
        >
          {labels.fromPlan}
          <span className="font-semibold">{planTopic}</span>
          {learnerLevel ? ` · ${labels.level} (${learnerLevel}).` : null}
        </p>
      ) : null}

      <ChatLog
        language={language}
        messages={chat.messages}
        onExample={askInText}
        onRetry={chat.retry}
        problem={chat.problem}
        voiceOn={voiceOn}
        waiting={chat.waiting}
      />

      <footer className="border-t border-slate-200/70 bg-white/70 p-3 backdrop-blur sm:p-4">
        <div className="mx-auto max-w-4xl">
          {voiceOn ? null : (
            <ChatInput
              language={language}
              onChange={setInput}
              onSend={send}
              placeholder={labels.placeholder}
              value={input}
              waiting={chat.waiting}
            />
          )}
          <p className="mt-2 text-center text-xs text-slate-500">{labels.aiNote}</p>
        </div>
      </footer>
    </div>
  );
}
