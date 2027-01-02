import { useEffect, useRef } from "react";

import { FormattedText } from "../tutor/FormattedText";
import type { HintResponse } from "../../types/question";

export function HintPanel({ hints }: { hints: HintResponse[] }) {
  const newest = useRef<HTMLDivElement>(null);
  useEffect(() => newest.current?.scrollIntoView?.({ block: "nearest" }), [hints]);

  if (hints.length === 0) return null;

  return (
    <div aria-live="polite" className="space-y-3 border-l-4 border-amber-300 pl-4">
      {hints.map((hint) => (
        <div key={hint.level} ref={newest}>
          <p className="text-xs font-semibold text-amber-800">Hint {hint.level} of 4</p>
          <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            <FormattedText text={hint.content} />
          </p>
          {hint.misconception ? (
            <p className="mt-1 text-sm text-amber-800">{hint.misconception.tip}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
