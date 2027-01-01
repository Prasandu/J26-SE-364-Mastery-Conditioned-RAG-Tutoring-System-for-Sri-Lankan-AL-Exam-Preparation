import { Link } from "react-router-dom";

import type { Attempt, PaperSummary } from "@/api/types";
import { Badge } from "@/components/Badge";
import { TiltCard } from "@/components/TiltCard";
import { paperSubtitle } from "@/lib/format";
import { paperProgress } from "@/lib/paperList";

interface Props {
  readonly paper: PaperSummary;
  readonly attempt?: Attempt;
  readonly showProgress: boolean; // off for a visitor, who has no attempts to show
  readonly onDelete?: () => void; // given only when this paper may be deleted
}

/**
 * One paper. The whole card opens it: the title's link is stretched over the card, so
 * the delete button can sit above it instead of inside a link.
 */
export function PaperCard({ paper, attempt, showProgress, onDelete }: Props) {
  const progress = paperProgress(attempt);
  const unfinished = attempt?.status === "in_progress";

  return (
    <TiltCard className="rounded-3xl">
      <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/80 shadow-glass backdrop-blur-xl transition hover:bg-white hover:shadow-2xl hover:shadow-brand-900/20">
        <div className="h-1.5 bg-linear-to-r from-brand-600 via-brand-400 to-brand-200" />

        <div className="flex flex-1 flex-col p-6">
          {showProgress && (
            <div className="mb-3">
              <Badge tone={progress.tone}>{progress.label}</Badge>
            </div>
          )}
          <h3 className="font-medium leading-snug text-slate-900">
            <Link
              to={unfinished ? `/attempts/${attempt.id}` : `/papers/${paper.id}`}
              className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand-500"
            >
              {paper.title}
            </Link>
          </h3>
          <p className="mt-2 text-sm text-slate-500">{paperSubtitle(paper)}</p>

          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-4 py-2 text-sm font-medium text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white"
            >
              {unfinished ? "Continue" : "Open paper"}
              <span className="transition group-hover:translate-x-0.5">&rarr;</span>
            </span>

            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Delete ${paper.title}`}
                className="relative z-10 rounded-full px-3 py-2 text-sm text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </article>
    </TiltCard>
  );
}
