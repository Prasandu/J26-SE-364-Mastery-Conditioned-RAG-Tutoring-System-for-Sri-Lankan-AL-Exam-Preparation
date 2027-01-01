import { Fragment } from "react";

import { chemParts } from "@/lib/chem";

/** Text with its chemistry shown as printed: lowered numbers, raised charges and powers. */
export function ChemText({ text }: { readonly text: string }) {
  return (
    <>
      {chemParts(text).map((part) => {
        if (part.kind === "sub") {
          return <sub key={part.at}>{part.text}</sub>;
        }
        if (part.kind === "sup") {
          return <sup key={part.at}>{part.text}</sup>;
        }
        return <Fragment key={part.at}>{part.text}</Fragment>;
      })}
    </>
  );
}
