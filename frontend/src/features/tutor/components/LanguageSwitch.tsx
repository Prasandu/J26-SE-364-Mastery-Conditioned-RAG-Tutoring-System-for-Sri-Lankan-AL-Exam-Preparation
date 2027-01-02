import type { Language } from "../types/tutor";

const NAMES: [Language, string][] = [
  ["en", "English"],
  ["si", "සිංහල"],
];

/** The language of the tutor's answers. */
export function LanguageSwitch({
  language,
  onChange,
}: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div className="flex rounded-full border border-slate-200 bg-white p-0.5 shadow-sm">
      {NAMES.map(([code, name]) => (
        <button
          aria-pressed={language === code}
          className={`rounded-full px-3.5 py-1 text-sm transition ${
            language === code
              ? "bg-brand-600 font-medium text-white shadow"
              : "text-slate-600 hover:text-slate-900"
          }`}
          key={code}
          onClick={() => onChange(code)}
          type="button"
        >
          {name}
        </button>
      ))}
    </div>
  );
}
