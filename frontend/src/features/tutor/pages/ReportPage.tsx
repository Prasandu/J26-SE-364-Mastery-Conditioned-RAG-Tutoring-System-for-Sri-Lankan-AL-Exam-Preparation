import { Button } from "@/components/Button";
import { EmptyState, ErrorBox } from "@/components/ErrorBox";
import LoadingState from "@/components/LoadingState";
import { PageTitle } from "@/components/PageTitle";
import { useCallback, useRef, useState } from "react";

import { ReportItemCard } from "../components/report/ReportItemCard";
import { ReportSummary } from "../components/report/ReportSummary";
import { NotShownNote, PapersNote } from "../components/review/PapersNote";
import { useAuth } from "../contexts/AuthContext";
import { useMarkedPapers } from "../hooks/useMarkedPapers";
import { savePdf } from "../services/pdf";
import { allPapersRead } from "../services/practiceApi";
import { getWivaranaReport } from "../services/studentsApi";

const CARD = "rounded-3xl border border-slate-200/80 bg-white p-5 shadow-glass sm:p-6";

/** The Wivarana report: every wrong answer, the right one, and how to get it. */
export function ReportPage() {
  const { user } = useAuth();
  const studentId = user!.id;
  const load = useCallback(() => getWivaranaReport(studentId), [studentId]);
  const { data: report, papers, problem, retry } = useMarkedPapers(load);
  const cards = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [pdfProblem, setPdfProblem] = useState("");

  async function download() {
    if (!cards.current) return;
    setPdfProblem("");
    setSaving(true);
    try {
      await savePdf([...cards.current.children] as HTMLElement[], "wivarana-report.pdf");
    } catch {
      setPdfProblem("The PDF could not be made. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const hasItems = report !== null && report.items.length > 0;
  return (
    <div className="space-y-5">
      <PageTitle
        actions={
          hasItems ? (
            <Button disabled={saving} onClick={download} variant="secondary">
              {saving ? "Making the PDF..." : "Download PDF"}
            </Button>
          ) : null
        }
        eyebrow="AI tutor"
        title="Wivarana report"
      >
        <p>Your wrong answers, the right answers, and how to get them.</p>
      </PageTitle>

      <div className={hasItems ? "space-y-4" : "mx-auto max-w-3xl space-y-4"}>
        {report || problem ? null : <LoadingState label="Making your report..." />}
        {problem ? (
          <>
            <ErrorBox message={problem} />
            <Button onClick={retry} size="sm" variant="secondary">
              Try again
            </Button>
          </>
        ) : null}
        {pdfProblem ? <ErrorBox message={pdfProblem} /> : null}
        {report ? <PapersNote onRetry={retry} papers={papers} /> : null}
        {report ? <NotShownNote papers={papers} /> : null}
        {report && !hasItems && allPapersRead(papers) && papers.cannot_show === 0 ? (
          <EmptyState title="No wrong answers yet">
            Answer a paper. When it is marked, each question you got wrong is explained here.
          </EmptyState>
        ) : null}
        {hasItems ? (
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start" ref={cards}>
            <section aria-label="Summary" className={CARD}>
              <ReportSummary report={report} />
            </section>
            {report.items.map((item, index) => (
              <section
                aria-label={`Question ${index + 1}`}
                className={`min-w-0 ${CARD}`}
                key={index}
              >
                <ReportItemCard item={item} number={index + 1} />
              </section>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
