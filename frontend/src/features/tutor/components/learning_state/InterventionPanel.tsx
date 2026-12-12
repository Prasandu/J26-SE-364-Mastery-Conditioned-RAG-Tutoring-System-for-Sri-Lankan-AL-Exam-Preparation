import type { Intervention } from "../../types/intervention";

export function InterventionPanel({ interventions }: { interventions: Intervention[] }) {
  if (interventions.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
        No particular struggles detected yet — keep going!
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {interventions.map((i, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-900"
        >
          {i.message}
        </div>
      ))}
    </div>
  );
}
