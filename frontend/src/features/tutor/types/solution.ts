// Worked steps: a solved question (services/tutor app/services/teaching/solution.py).

import type { ChemEquationBlock } from "./teaching";
import type { Citation } from "./tutor";

export interface Calculation {
  formula: string;
  result: string;
  /** True when the server worked it out again and got the same number. */
  checked: boolean;
}

export interface SolutionStep {
  title: string;
  explanation: string;
  why: string;
  calculation: Calculation | null;
  equation: ChemEquationBlock | null;
  /** An equation the server could not read, so it is not checked. */
  equation_text: string;
}

export interface Solution {
  status: "solved" | "not_chemistry" | "unclear" | "not_solved" | "unavailable";
  /** Shown instead of the steps when the status is not "solved". */
  message: string;
  idea: string;
  given: string[];
  steps: SolutionStep[];
  answer: string;
  common_mistake: string;
  citations: Citation[];
  /** False: the AI used its own knowledge, not the NIE books. */
  from_books: boolean;
}
