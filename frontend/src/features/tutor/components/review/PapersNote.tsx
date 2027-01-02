import { Button } from "@/components/Button";
import { Link } from "react-router-dom";

import type { PapersState } from "../../types/practice";

const answers = (count: number) => `${count} more wrong ${count === 1 ? "answer" : "answers"}`;

interface PapersNoteProps {
  papers: PapersState;
  onRetry: () => void;
}

/** Says that the marked papers are being read, or that some could not be read. */
export function PapersNote({ papers, onRetry }: PapersNoteProps) {
  if (papers === "reading") {
    return (
      <p className="text-center text-xs text-slate-500" role="status">
        Reading your marked papers... The first time can take a minute or two.
      </p>
    );
  }
  if (papers !== "failed" && papers.not_read === 0) return null;
  return (
    <div
      className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-amber-800"
      role="alert"
    >
      {papers === "failed"
        ? "Your marked papers could not be read just now."
        : `${answers(papers.not_read)} could not be read just now.`}
      <Button onClick={onRetry} size="sm" variant="ghost">
        Try again
      </Button>
    </div>
  );
}

/** Says why some wrong answers are not in the list, and what to do with them. */
export function NotShownNote({ papers }: { papers: PapersState }) {
  if (typeof papers === "string" || papers.cannot_show === 0) return null;
  return (
    <p className="px-3 text-xs leading-relaxed text-slate-500" role="note">
      {answers(papers.cannot_show)} {papers.cannot_show === 1 ? "is" : "are"} not in this list: the
      question is only in the paper&apos;s PDF, or your answer is a drawing. Add a photo of the
      question in{" "}
      <Link className="font-medium text-brand-700 underline" to="/tutor/worked-example">
        Worked steps
      </Link>
      .
    </p>
  );
}
