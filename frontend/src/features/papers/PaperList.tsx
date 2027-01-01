import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { myAttempts } from "@/api/attempts";
import { ApiError } from "@/api/client";
import { deleteMyPractice, myPapers } from "@/api/practice";
import type { Attempt, PaperSummary } from "@/api/types";
import { buttonClass } from "@/components/buttonStyle";
import ConfirmDialog from "@/components/ConfirmDialog";
import { EmptyState, ErrorBox } from "@/components/ErrorBox";
import { PageTitle } from "@/components/PageTitle";
import { CardSkeleton } from "@/components/Spinner";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";
import type { PaperGroup, PaperSort } from "@/lib/paperList";
import { inGroup, latestAttempts, searchPapers, sortPapers } from "@/lib/paperList";

import { PaperCard } from "./PaperCard";
import { PaperFilters } from "./PaperFilters";

const NO_ATTEMPTS = () => Promise.resolve<Attempt[]>([]);

/** The published papers, plus a signed-in student's own practice papers. */
export function PaperList() {
  // A signed-in student's own practice papers appear alongside the shared ones -
  // the request's Authorization token decides that, see api/practice.ts.
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  // [user]: reload when login state changes, even though the call itself does not
  // reference user directly - the token it sends comes from storage, not a prop.
  const { data: papers, error, loading, reload } = useApi(myPapers, [user]);
  const attempts = useApi(isStudent ? myAttempts : NO_ATTEMPTS, [user]);
  const latest = useMemo(() => latestAttempts(attempts.data ?? []), [attempts.data]);
  // Without the attempts there is no telling which papers were answered, so no
  // status is claimed and no delete button is offered.
  const knowsProgress = isStudent && attempts.data !== null;

  const [group, setGroup] = useState<PaperGroup>("all");
  const [typed, setTyped] = useState("");
  const [sort, setSort] = useState<PaperSort>("newest");
  const [doomed, setDoomed] = useState<PaperSummary | null>(null);

  const shown = sortPapers(searchPapers(inGroup(papers ?? [], group), typed), sort);

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="Papers"
        title="Choose a paper"
        actions={
          isStudent && (
            <Link
              to="/practice"
              className={`${buttonClass("primary", "lg")} w-full ring-4 ring-brand-200/70 sm:w-auto`}
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden="true">
                <path
                  d="M10 4v12M4 10h12"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              Make a practice paper
            </Link>
          )
        }
      >
        <p>Answer on screen, or photograph your written answers and your MCQ sheet.</p>
      </PageTitle>

      {loading && <CardSkeleton />}

      {error && (
        <ErrorBox
          message={error}
          hint="Start the service with: uvicorn app.main:app --reload --port 8001"
        />
      )}

      {papers?.length === 0 && (
        <EmptyState title="No published papers yet">
          Papers appear here once a teacher publishes them. You can also make your own practice
          paper.
        </EmptyState>
      )}

      {papers && papers.length > 0 && (
        <>
          <PaperFilters
            papers={papers}
            group={group}
            typed={typed}
            sort={sort}
            onGroup={setGroup}
            onType={setTyped}
            onSort={setSort}
          />

          {shown.length === 0 ? (
            <EmptyState title="No papers match">
              Try another tab, or clear the search box.
            </EmptyState>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((paper) => {
                const attempt = latest.get(paper.id);
                const canDelete = knowsProgress && paper.is_practice && !attempt;
                return (
                  <li key={paper.id}>
                    <PaperCard
                      paper={paper}
                      attempt={attempt}
                      showProgress={knowsProgress}
                      onDelete={canDelete ? () => setDoomed(paper) : undefined}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {doomed && (
        <DeleteDialog
          paper={doomed}
          onClose={() => setDoomed(null)}
          onDeleted={() => {
            setDoomed(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function DeleteDialog({
  paper,
  onClose,
  onDeleted,
}: {
  readonly paper: PaperSummary;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setProblem(null);
    try {
      await deleteMyPractice(paper.id);
      onDeleted();
    } catch (cause) {
      setProblem(cause instanceof ApiError ? cause.message : String(cause));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      id="delete-practice-paper"
      title="Delete this practice paper?"
      confirmLabel={busy ? "Deleting..." : "Delete paper"}
      cancelLabel="Keep it"
      busy={busy}
      onConfirm={() => void remove()}
      onCancel={onClose}
    >
      <p>{paper.title}</p>
      <p>You have not answered it yet, so no marks are lost. This cannot be undone.</p>
      {problem && <ErrorBox message={problem} />}
    </ConfirmDialog>
  );
}
