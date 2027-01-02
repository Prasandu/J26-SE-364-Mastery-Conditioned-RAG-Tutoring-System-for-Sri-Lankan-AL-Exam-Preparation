import type { WivaranaReport } from "../../types/report";

/** How many, which topics, and where to start. */
export function ReportSummary({ report }: { report: WivaranaReport }) {
  const total = report.items.length;
  const done = report.items.filter((item) => item.done).length;
  const first = report.topics.find((topic) => topic.done < topic.wrong);

  return (
    <div className="space-y-3 text-sm text-slate-800">
      <p className="text-xs text-slate-500">
        Made on {new Date(report.generated_at).toLocaleString()}
      </p>
      <p className="text-base">
        You have <strong>{total}</strong> wrong {total === 1 ? "answer" : "answers"}.{" "}
        <strong>{done}</strong> done, <strong>{total - done}</strong> still to do.
      </p>
      <p className="rounded-2xl bg-brand-50 px-4 py-2 text-brand-900">
        {first ? (
          <>
            <strong>Start with {first.topic}.</strong> It has the most left to do. For each
            question, read how to get the right answer, then try it again yourself.
          </>
        ) : (
          "You have answered every one of them right since. Well done."
        )}
      </p>
      <table className="w-full text-left">
        <thead className="text-xs uppercase tracking-widest text-slate-500">
          <tr>
            <th className="py-1 font-semibold">Topic</th>
            <th className="py-1 text-right font-semibold">Wrong</th>
            <th className="py-1 text-right font-semibold">Done</th>
          </tr>
        </thead>
        <tbody>
          {report.topics.map((topic) => (
            <tr className="border-t border-slate-200/70" key={topic.topic}>
              <td className="py-1">{topic.topic}</td>
              <td className="py-1 text-right tabular-nums">{topic.wrong}</td>
              <td className="py-1 text-right tabular-nums">{topic.done}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {report.misconceptions.length > 0 ? (
        <div>
          <h2 className="font-semibold">Possible misconceptions</h2>
          <p className="text-xs text-slate-500">
            An automatic check found these, so they may be wrong.
          </p>
          <ul className="list-inside list-disc">
            {report.misconceptions.map((found) => (
              <li key={found.misconception_id}>
                {found.note} {found.tip}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
