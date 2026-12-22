import { Button } from "@/components/Button";
import { PageTitle } from "@/components/PageTitle";
import { useEffect, useState } from "react";
import { FormattedText } from "../components/tutor/FormattedText";
import { useAuth } from "../contexts/AuthContext";
import { getConsultation } from "../services/studentsApi";
import type { Consultation } from "../types/consultation";

export function ConsultationPage() {
  const { user } = useAuth();
  const studentId = user!.id;

  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function loadConsultation(id: string) {
    setLoading(true);
    setError(null);
    getConsultation(id)
      .then(setConsultation)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load consultation"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadConsultation(studentId);
  }, [studentId]);

  return (
    <div className="space-y-5">
      <PageTitle eyebrow="AI tutor" title="How are you doing?">
        <p>A quick check-in based on your recent practice.</p>
      </PageTitle>

      <div className="mx-auto max-w-2xl">
        {loading && <p className="text-slate-400">Thinking about how to best support you...</p>}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm text-rose-700">Could not load consultation: {error}</p>
            <Button
              variant="danger"
              size="sm"
              className="mt-2"
              onClick={() => loadConsultation(studentId)}
            >
              Retry
            </Button>
          </div>
        )}

        {consultation && (
          <>
            {!consultation.has_data && (
              <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
                {consultation.revision_plan}
              </div>
            )}

            {consultation.has_data && (
              <>
                <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-brand-900">
                    <FormattedText text={consultation.revision_plan} />
                  </p>
                </div>

                <details className="mt-4 rounded-3xl border border-white/80 bg-white/80 shadow-glass backdrop-blur-xl p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-700">
                    What's behind this (questions you've been finding tricky)
                  </summary>
                  <ul className="mt-2 space-y-1 text-sm text-slate-700">
                    {consultation.weak_topics.map((wt) => (
                      <li key={wt.question_code}>
                        <span className="font-medium">{wt.question_code}</span> (Unit {wt.unit}) —{" "}
                        {wt.reason}
                        {wt.prerequisite_names.length > 0 && (
                          <span className="text-amber-700">
                            {" "}
                            (builds on: {wt.prerequisite_names.join(", ")})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )}

            <div className="mt-4 rounded-3xl border border-white/80 bg-white/80 shadow-glass backdrop-blur-xl p-4">
              <h2 className="mb-2 text-sm font-semibold text-slate-700">
                A few general wellbeing tips
              </h2>
              <p className="mb-2 text-xs text-slate-400">
                General advice, not personalized — this app doesn't detect your actual emotional
                state.
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {consultation.wellness_tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
