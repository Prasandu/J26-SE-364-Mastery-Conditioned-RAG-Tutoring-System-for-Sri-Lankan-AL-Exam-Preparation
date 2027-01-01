import { useCallback, useMemo } from "react";
import { useLocation, useParams } from "react-router-dom";

import { getPaper } from "@/api/papers";
import { practiceTopics } from "@/api/practice";
import type { Section } from "@/api/types";
import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";
import { ErrorBox } from "@/components/ErrorBox";
import { PageTitle } from "@/components/PageTitle";
import { Spinner } from "@/components/Spinner";
import { useApi } from "@/hooks/useApi";
import { paperSubtitle } from "@/lib/format";
import { modeName, sectionName } from "@/lib/questions";

import type { MadeNote } from "./DroppedNote";
import { DroppedNote } from "./DroppedNote";
import { PaperSummaryCard } from "./PaperSummaryCard";
import { QuestionTree } from "./QuestionTree";

export function PaperDetail() {
  const { paperId } = useParams();
  const id = Number(paperId);
  // Set only when this page was reached by generating the paper (see PracticePage).
  const made = useLocation().state as MadeNote | null;

  const load = useCallback((signal: AbortSignal) => getPaper(id, signal), [id]);
  const { data: paper, error, loading } = useApi(load, [id]);
  // Only for showing topic names. If it fails, the codes are shown instead.
  const topics = useApi(practiceTopics, []);
  const topicNames = useMemo(
    () => new Map((topics.data ?? []).map((topic) => [topic.code, topic.name])),
    [topics.data],
  );

  if (!Number.isInteger(id)) {
    return <ErrorBox message={`"${paperId}" is not a paper id`} />;
  }
  if (loading) {
    return <Spinner label="Loading paper..." />;
  }
  if (error || !paper) {
    return <ErrorBox message={error ?? "Paper not found"} />;
  }

  return (
    <div className="space-y-6">
      <PageTitle eyebrow="Paper" title={paper.title}>
        {paperSubtitle(paper)}
      </PageTitle>

      {made?.dropped && (
        <DroppedNote kept={made.kept} dropped={made.dropped} keptDespite={made.keptDespite} />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <aside className="lg:sticky lg:top-24 lg:order-2">
          <PaperSummaryCard paper={paper} />
        </aside>

        <div className="space-y-6">
          {paper.sections.map((section) => (
            <Card key={section.id}>
              <SectionHeader section={section} />
              <div className="mt-5">
                <QuestionTree questions={section.questions} topicNames={topicNames} />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ section }: { readonly section: Section }) {
  const kind = modeName(section.answer_mode);
  // "Multiple choice" twice in one line helps nobody.
  const titleSaysKind = section.title.toLowerCase().includes(kind.toLowerCase());
  const count = section.questions.length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 pb-3">
        <h2 className="font-medium">
          {sectionName(section.code)} <span className="text-slate-400">·</span> {section.title}
        </h2>
        {!titleSaysKind && <Badge>{kind}</Badge>}
        {section.choose_count && <Badge tone="warn">Answer any {section.choose_count}</Badge>}
        <span className="ml-auto text-sm text-slate-400">
          {count} {count === 1 ? "question" : "questions"}
        </span>
      </div>

      {section.instructions && (
        <p className="mt-3 text-sm italic text-slate-500">{section.instructions}</p>
      )}
    </>
  );
}
