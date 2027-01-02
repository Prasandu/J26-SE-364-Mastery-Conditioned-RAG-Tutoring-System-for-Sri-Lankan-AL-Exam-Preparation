import { useEffect, useState } from "react";

import { useAuth } from "../contexts/AuthContext";
import { importWrongAnswers } from "../services/practiceApi";
import type { PapersState } from "../types/practice";

// One reading for each student, also when they go from one page to the other meanwhile.
const reading = new Map<string, Promise<PapersState>>();

function readPapers(studentId: string): Promise<PapersState> {
  const now = reading.get(studentId);
  if (now) return now;
  const started = importWrongAnswers()
    .catch(() => "failed" as const)
    .finally(() => reading.delete(studentId));
  reading.set(studentId, started);
  return started;
}

/**
 * Loads something that is made from the student's wrong answers. What is saved already is
 * there at once. Then the marked papers are read, which can take a minute, and it is loaded
 * again when that brought something new. `load` must stay the same between renders.
 */
export function useMarkedPapers<Data>(load: () => Promise<Data>) {
  const studentId = useAuth().user!.id;
  const [data, setData] = useState<Data | null>(null);
  const [papers, setPapers] = useState<PapersState>("reading");
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let left = false;
    async function run() {
      const saved = await load();
      if (left) return;
      setData(saved);
      const read = await readPapers(studentId);
      // After a failure too: some papers may have been saved before it.
      const changed = typeof read === "string" || read.added > 0;
      const newest = changed ? await load() : null;
      if (left) return;
      if (newest) setData(newest);
      setPapers(read);
    }
    run().catch((cause: unknown) => {
      if (!left) setProblem(cause instanceof Error ? cause.message : String(cause));
    });
    return () => {
      left = true;
    };
  }, [load, studentId, tries]);

  function change(next: (data: Data) => Data) {
    setData((now) => now && next(now));
  }

  function retry() {
    setProblem("");
    setPapers("reading");
    setTries(tries + 1);
  }

  return { data, papers, problem, change, retry };
}
