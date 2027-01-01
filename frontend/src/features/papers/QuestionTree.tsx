import type { Question } from "@/api/types";
import { Badge } from "@/components/Badge";
import { ChemText } from "@/components/ChemText";
import { DataTable } from "@/components/DataTable";
import { QuestionText } from "@/components/QuestionText";
import { fullLabel, marks } from "@/lib/format";

interface Props {
  readonly questions: Question[];
  readonly parentLabel?: string;
  // Topic code -> name, so a student reads "Chemical equilibrium", not "U07".
  readonly topicNames?: ReadonlyMap<string, string>;
}

/** Shows a question and its sub-questions, indented one level per depth. */
export function QuestionTree({ questions, parentLabel = "", topicNames }: Props) {
  return (
    <ol className="space-y-6">
      {questions.map((question) => {
        const label = fullLabel(parentLabel, question.label);
        return (
          <li key={question.id}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 font-mono text-sm text-brand-700">{label}</span>
              <div className="min-w-0 flex-1">
                <QuestionText text={question.text} />

                {question.table && (
                  <div className="overflow-x-auto">
                    <DataTable table={question.table} />
                  </div>
                )}

                {question.options && (
                  <ul className="mt-2 space-y-1">
                    {question.options.map((option) => (
                      <li key={option.label} className="flex gap-2 text-sm text-slate-600">
                        <span className="font-mono text-slate-400">({option.label})</span>
                        <span>
                          <ChemText text={option.text} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {(question.max_marks !== null || question.topics.length > 0) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {question.max_marks !== null && (
                      <Badge tone="good">{marks(question.max_marks)}</Badge>
                    )}
                    {question.topics.map((topic) => (
                      <Badge key={topic} title={topic}>
                        {topicNames?.get(topic) ?? topic}
                      </Badge>
                    ))}
                  </div>
                )}

                {question.sub_questions.length > 0 && (
                  <div className="mt-4 border-l border-slate-200 pl-4">
                    <QuestionTree
                      questions={question.sub_questions}
                      parentLabel={label}
                      topicNames={topicNames}
                    />
                  </div>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
