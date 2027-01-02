import { ChemText } from "@/components/ChemText";

import type { AnswerOption } from "../../types/practice";

const POINT_MARK = "- ";

/** An answer as the student would read it: an option with its text, or a list of points. */
export function AnswerText({ answer, options }: { answer: string; options: AnswerOption[] }) {
  // Some papers accept two options: "4/5".
  const chosen = answer.split("/").map((label) => options.find((o) => o.label === label.trim()));
  if (options.length > 0 && chosen.every((option) => option !== undefined)) {
    return (
      <span>
        {chosen.map((option, index) => (
          <span key={option.label}>
            {index > 0 ? " or " : null}({option.label}) <ChemText text={option.text} />
          </span>
        ))}
      </span>
    );
  }
  const lines = answer.split("\n");
  if (lines.every((line) => line.startsWith(POINT_MARK))) {
    return (
      <ul className="list-inside list-disc">
        {lines.map((line) => (
          <li key={line}>
            <ChemText text={line.slice(POINT_MARK.length)} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <span className="whitespace-pre-wrap">
      <ChemText text={answer} />
    </span>
  );
}
