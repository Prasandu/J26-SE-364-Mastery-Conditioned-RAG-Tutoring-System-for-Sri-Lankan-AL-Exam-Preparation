import { ChemText } from "./ChemText";
import { hasParts, layoutLines } from "@/lib/questionLayout";

// One label column. A line's text starts this far in for every level above it.
const STEP_REM = 2.25;

/**
 * A question's wording, laid out like the real paper: parts (a), (b) and their
 * sub-parts stepped in, each part's marks at the right-hand end, and the chemistry
 * shown as printed.
 */
export function QuestionText({ text }: { readonly text: string }) {
  const lines = layoutLines(text);
  if (!hasParts(lines)) {
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
        <ChemText text={text} />
      </p>
    );
  }

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {lines.map((line) => {
        const levelsIn = line.depth - line.labels.length;
        const opensPart = levelsIn === 0 && line.labels.length > 0;
        return (
          <div
            key={line.at}
            className={`flex items-baseline ${opensPart ? "pt-1.5" : ""}`}
            style={{ paddingLeft: `${levelsIn * STEP_REM}rem` }}
          >
            {line.labels.map((label) => (
              <span
                key={label}
                className="shrink-0 font-medium text-brand-700"
                style={{ width: `${STEP_REM}rem` }}
              >
                {label}
              </span>
            ))}
            {line.text && (
              <span className="min-w-0 flex-1">
                <ChemText text={line.text} />
              </span>
            )}
            {line.marks && (
              <span className="ml-auto shrink-0 pl-3 text-xs font-semibold italic text-slate-500">
                {line.marks}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
