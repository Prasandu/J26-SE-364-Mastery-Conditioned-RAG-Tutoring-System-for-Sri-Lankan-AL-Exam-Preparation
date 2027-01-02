import { ChemText } from "@/components/ChemText";
import type { ReactNode } from "react";

import type { Language } from "../../types/tutor";

/** What the student wrote, on the right. */
export function StudentBubble({ text }: { text: string }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap wrap-anywhere rounded-3xl rounded-br-md bg-linear-to-b from-brand-500 to-brand-700 px-4 py-3 text-white shadow-sm shadow-brand-600/25 sm:max-w-[min(75%,48rem)]">
      <ChemText text={text} />
    </p>
  );
}

/** A reply, on the left. */
export function TutorBubble({ language, children }: { language: Language; children: ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <span aria-hidden="true" className="glass-ball mb-1 size-7 shrink-0" />
      <div
        className="min-w-0 max-w-[85%] space-y-3 rounded-3xl rounded-bl-md border border-slate-200/80 bg-white px-4 py-3 text-slate-900 shadow-sm sm:max-w-[min(75%,48rem)]"
        lang={language}
      >
        {children}
      </div>
    </div>
  );
}
