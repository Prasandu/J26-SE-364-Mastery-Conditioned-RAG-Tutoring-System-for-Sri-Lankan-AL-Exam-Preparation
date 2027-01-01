import type { PaperDetail } from "@/api/types";
import { Card } from "@/components/Card";
import { StartAttempt } from "@/features/attempt/StartAttempt";
import { modeName, paperSize, sectionName } from "@/lib/questions";
import { shortMinutes } from "@/lib/shape";

/**
 * What the student is about to sit, and the button that starts it. It stays in view
 * beside the questions on a wide screen, so Start is never a scroll away.
 */
export function PaperSummaryCard({ paper }: { readonly paper: PaperDetail }) {
  const size = paperSize(paper);

  return (
    <Card>
      <h2 className="font-medium">Before you start</h2>

      <dl className="mt-4 grid grid-cols-[1fr_1fr_1.3fr] gap-2 text-center">
        <Fact label="Questions" value={String(size.questions)} />
        <Fact label="Marks" value={String(size.marks)} />
        <Fact label="Time" value={shortMinutes(paper.duration_minutes)} />
      </dl>

      <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
        {paper.sections.map((section) => (
          <li key={section.id} className="flex justify-between gap-3">
            <span>
              {sectionName(section.code)}{" "}
              <span className="text-slate-400">· {modeName(section.answer_mode)}</span>
            </span>
            <span className="shrink-0 tabular-nums text-slate-500">{section.questions.length}</span>
          </li>
        ))}
      </ul>

      {paper.is_practice && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Written by AI for your practice and not checked by a teacher. If a question looks wrong,
          tell your teacher.
        </p>
      )}

      <p className="mb-4 mt-4 text-sm text-slate-500">
        The timer starts when you press Start. Your answers save as you go.
      </p>
      <StartAttempt paperId={paper.id} />
    </Card>
  );
}

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-2xl bg-brand-50/70 px-2 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold leading-tight text-slate-900">{value}</dd>
    </div>
  );
}
