import { Fragment } from "react";

import type { ChemEquationBlock } from "../../types/teaching";
import { formulaParts } from "./formula";

function Formula({ formula }: { formula: string }) {
  return (
    <span className="whitespace-nowrap">
      {formulaParts(formula).map((part, index) =>
        part.kind === "sub" ? (
          <sub key={index}>{part.text}</sub>
        ) : part.kind === "sup" ? (
          <sup key={index}>{part.text}</sup>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </span>
  );
}

function Side({ terms }: { terms: { coefficient: number; formula: string }[] }) {
  return (
    <>
      {terms.map((term, index) => (
        <Fragment key={index}>
          {index > 0 ? " + " : ""}
          {term.coefficient > 1 ? `${term.coefficient} ` : ""}
          <Formula formula={term.formula} />
        </Fragment>
      ))}
    </>
  );
}

/** An equation the server has balanced, with real subscripts and charges. */
export function ChemEquation({
  equation,
  caption,
}: {
  equation: ChemEquationBlock;
  caption: string;
}) {
  return (
    <figure className="rounded-lg bg-slate-50 p-2">
      <p className="text-base" data-testid="chem-equation">
        <Side terms={equation.reactants} /> {equation.arrow === "<=>" ? "⇌" : "→"}{" "}
        <Side terms={equation.products} />
      </p>
      <figcaption className="text-xs text-slate-500">{caption}</figcaption>
    </figure>
  );
}
