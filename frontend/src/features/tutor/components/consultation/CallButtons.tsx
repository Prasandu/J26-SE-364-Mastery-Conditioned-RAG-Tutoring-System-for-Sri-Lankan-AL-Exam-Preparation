import { buttonClass } from "@/components/buttonStyle";

import type { Language } from "../../types/tutor";
import { PhoneIcon } from "../icons";

const CALL = { en: "Call", si: "අමතන්න" } as const; // a draft translation until it is reviewed
const NUMBERS = /\b(?:1926|1333|1929|1990|119)\b/g;

/** A button to call each number that a help message names. */
export function CallButtons({ text, language }: { text: string; language: Language }) {
  return (
    <div className="flex flex-wrap gap-2">
      {[...new Set(text.match(NUMBERS))].map((number) => (
        <a className={buttonClass("primary", "sm")} href={`tel:${number}`} key={number}>
          <PhoneIcon className="size-4" />
          {CALL[language]} {number}
        </a>
      ))}
    </div>
  );
}
