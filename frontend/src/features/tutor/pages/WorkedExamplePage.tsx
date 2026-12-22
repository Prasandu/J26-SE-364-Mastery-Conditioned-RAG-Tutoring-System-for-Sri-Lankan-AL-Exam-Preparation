import { Button } from "@/components/Button";
import { PageTitle } from "@/components/PageTitle";
import { useState, type FormEvent } from "react";

import { Whiteboard } from "../components/whiteboard/Whiteboard";
import { getSolutionConcentrationExample } from "../services/teachingApi";
import type { ValidatedTeaching } from "../types/teaching";

/** TUT-014 Mode B: concentration of a solution, worked and checked step by step. */
export function WorkedExamplePage() {
  const [solute, setSolute] = useState("Na2CO3");
  const [mass, setMass] = useState("26.5");
  const [molarMass, setMolarMass] = useState("106");
  const [volume, setVolume] = useState("250");
  const [result, setResult] = useState<ValidatedTeaching | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      setResult(
        await getSolutionConcentrationExample({
          solute,
          mass_g: Number(mass),
          molar_mass_g_per_mol: Number(molarMass),
          volume_cm3: Number(volume),
        }),
      );
    } catch {
      setError("Could not work this out. Check the values and try again.");
    } finally {
      setLoading(false);
    }
  }

  const field =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-inner shadow-slate-900/5 transition focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-400/15";
  return (
    <div className="space-y-5">
      <PageTitle eyebrow="AI tutor" title="Worked example: concentration of a solution">
        <p>
          Enter your own values. Every step is calculated and checked by the server, not written by
          an AI.
        </p>
      </PageTitle>

      <div className="mx-auto max-w-3xl space-y-4 rounded-3xl border border-white/80 bg-white/80 p-6 shadow-glass backdrop-blur-xl sm:p-8">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
          <label className="text-sm">
            Solute formula
            <input className={field} onChange={(e) => setSolute(e.target.value)} value={solute} />
          </label>
          <label className="text-sm">
            Mass (g)
            <input
              className={field}
              inputMode="decimal"
              onChange={(e) => setMass(e.target.value)}
              value={mass}
            />
          </label>
          <label className="text-sm">
            Molar mass (g mol⁻¹)
            <input
              className={field}
              inputMode="decimal"
              onChange={(e) => setMolarMass(e.target.value)}
              value={molarMass}
            />
          </label>
          <label className="text-sm">
            Volume of solution (cm³)
            <input
              className={field}
              inputMode="decimal"
              onChange={(e) => setVolume(e.target.value)}
              value={volume}
            />
          </label>
          <Button className="sm:col-span-2" disabled={loading} type="submit">
            {loading ? "Working it out..." : "Show worked steps"}
          </Button>
        </form>
        {error ? (
          <p className="text-sm text-rose-700" role="alert">
            {error}
          </p>
        ) : null}
        {result ? <Whiteboard result={result} /> : null}
      </div>
    </div>
  );
}
