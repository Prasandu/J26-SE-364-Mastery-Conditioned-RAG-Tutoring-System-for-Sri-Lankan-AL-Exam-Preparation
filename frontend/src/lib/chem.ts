// Showing chemistry the way a paper prints it: H2SO4 with its numbers lowered,
// SO4^2- with its charge raised, mol dm-3 with its power raised.
//
// Display only. The stored text is never changed, so what is marked stays exactly
// what was written. Pure functions, no React.

export type ChemKind = "plain" | "sub" | "sup";

export interface ChemPart {
  text: string;
  kind: ChemKind;
  at: number; // where this part starts in the original text: a stable key
}

const ELEMENTS = new Set(
  (
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn " +
    "Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La " +
    "W Pt Au Hg Tl Pb Bi Rn U"
  ).split(" "),
);

// One element with a number is only a formula when it is one of these. Anything
// else ("U14", "P1", "K2") is far more likely a code or a label.
const SMALL_MOLECULES = new Set(["H2", "N2", "O2", "O3", "F2", "Cl2", "Br2", "I2", "P4", "S8"]);

const UNITS = "mol|min|atm|kPa|dm|cm|mm|nm|km|kg|mg|kJ|Pa|m|g|s|K|L|J|h";
const LENGTHS = "dm|cm|mm|nm|km|m";
const MINUS = "\u2212";

const PATTERN = new RegExp(
  [
    "(?<arrow><=>|<->|->)",
    "(?<times>(?<=\\d)\\s*[xX]\\s*(?=10\\^))",
    "\\^(?<power>[+-]?\\d+[+-]?|[+-])",
    `\\b(?<unit>${UNITS})(?<exponent>-\\d)(?!\\w)`,
    // dm6 and mol2 turn up in the units of Kc and Kp.
    `\\b(?<length>${LENGTHS}|mol)(?<lengthPower>[23]|(?<=dm)[69])(?!\\w)`,
    "(?<![A-Za-z])(?<formula>(?:[A-Z][a-z]?\\d*|\\((?:[A-Z][a-z]?\\d*)+\\)\\d*)+)" +
      "(?<charge>[+-](?![A-Za-z0-9]))?(?![A-Za-z0-9])",
  ].join("|"),
  "g",
);

/** The text split into plain, lowered and raised parts. */
export function chemParts(text: string): ChemPart[] {
  const parts: ChemPart[] = [];
  let from = 0;
  for (const match of text.matchAll(PATTERN)) {
    const at = match.index;
    const found = partsFor(match, text.charAt(at + match[0].length) === "^");
    if (found === null) {
      continue;
    }
    push(parts, text.slice(from, at), "plain", from);
    for (const part of found) {
      push(parts, part.text, part.kind, at + part.at);
    }
    from = at + match[0].length;
  }
  push(parts, text.slice(from), "plain", from);
  return parts;
}

function partsFor(match: RegExpMatchArray, caretNext: boolean): ChemPart[] | null {
  const groups = match.groups ?? {};
  if (groups.arrow) {
    return [{ text: groups.arrow === "->" ? "\u2192" : "\u21cc", kind: "plain", at: 0 }];
  }
  if (groups.times !== undefined) {
    return [{ text: " \u00d7 ", kind: "plain", at: 0 }];
  }
  if (groups.power) {
    return [{ text: minus(groups.power), kind: "sup", at: 0 }];
  }
  if (groups.unit) {
    return raised(groups.unit, minus(groups.exponent));
  }
  if (groups.length) {
    return raised(groups.length, groups.lengthPower);
  }
  return formulaParts(groups.formula, groups.charge, caretNext);
}

function raised(base: string, power: string): ChemPart[] {
  return [
    { text: base, kind: "plain", at: 0 },
    { text: power, kind: "sup", at: base.length },
  ];
}

/** A formula's parts, or null when the word only looks like one. */
function formulaParts(
  formula: string,
  charge: string | undefined,
  caretNext: boolean,
): ChemPart[] | null {
  const symbols = formula.match(/[A-Z][a-z]?/g) ?? [];
  const hasNumber = /\d/.test(formula);
  if (!symbols.every((symbol) => ELEMENTS.has(symbol)) || !(hasNumber || charge)) {
    return null;
  }
  const oneElement = symbols.length === 1 && !formula.includes("(");
  if (oneElement && !charge && !caretNext && !SMALL_MOLECULES.has(formula)) {
    return null;
  }

  // "SO42-" is SO4 with a 2- charge, and "Fe2+" is Fe with one: the last number
  // belongs to the charge when the formula could not need it for itself.
  const tail = /\d+$/.exec(formula)?.[0] ?? "";
  const magnitude = charge && (tail.length >= 2 || (tail.length === 1 && oneElement)) ? 1 : 0;
  const body = formula.slice(0, formula.length - magnitude);

  const parts: ChemPart[] = [];
  for (let index = 0; index < body.length; index += 1) {
    const char = body.charAt(index);
    push(parts, char, /\d/.test(char) ? "sub" : "plain", index);
  }
  if (charge) {
    push(parts, formula.slice(body.length) + minus(charge), "sup", body.length);
  }
  return parts;
}

function minus(text: string): string {
  return text.replace("-", MINUS);
}

/** Adds to the list, joining a part onto the one before it when they are the same kind. */
function push(parts: ChemPart[], text: string, kind: ChemKind, at: number): void {
  if (text === "") {
    return;
  }
  const last = parts.at(-1);
  if (last?.kind === kind) {
    last.text += text;
    return;
  }
  parts.push({ text, kind, at });
}
