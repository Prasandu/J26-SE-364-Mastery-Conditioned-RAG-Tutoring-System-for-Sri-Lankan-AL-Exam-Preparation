import type { Language } from "../../types/tutor";

// The same numbers as in services/tutor/app/services/consultation/safety.py.
// Sinhala strings are a draft translation until they are reviewed.
const LABELS = {
  en: {
    title: "Talk to a real person, day or night:",
    lines: [
      ["1926", "Mental Health Helpline"],
      ["1333", "CCCline"],
      ["1929", "Childline, under 18"],
    ],
  },
  si: {
    title: "දවල් රෑ කෙනෙක් එක්ක කතා කරන්න:",
    lines: [
      ["1926", "මානසික සෞඛ්‍ය සේවය"],
      ["1333", "CCCline"],
      ["1929", "ළමා සේවය, අවුරුදු 18ට අඩු"],
    ],
  },
} as const;

/** Numbers to call. They are always on the page, whatever the AI does. */
export function HelpLines({ language }: { language: Language }) {
  const { title, lines } = LABELS[language];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-brand-100 bg-brand-50/90 px-5 py-2 text-sm text-brand-900">
      <span>{title}</span>
      {lines.map(([number, name]) => (
        <a className="hover:underline" href={`tel:${number}`} key={number}>
          <strong>{number}</strong> <span className="text-xs">{name}</span>
        </a>
      ))}
    </div>
  );
}
