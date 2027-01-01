// Reading a question's text the way the real paper lays it out: parts (a), (b),
// sub-parts (i), (ii), a further split I., II., and the marks at the end of a part.
//
// Display only - the text itself is not changed. Pure functions, no React.

export interface LayoutLine {
  labels: string[]; // the labels this line opens with, e.g. ["(a)", "(i)"]
  text: string;
  depth: number; // how far in the text sits: 0 for the stem, 1 under (a), 2 under (i), ...
  marks: string | null; // "(6 marks)" when the line ends a part
  at: number; // the line's number in the text: a stable key
}

// One level of the layout each: (a)-(h), then (i)-(x), then I.-V.
const LEVELS = [/^\(([a-h])\)\s*/, /^\((i{1,3}|iv|v|vi{1,3}|ix|x)\)\s*/, /^(I{1,3}|IV|V)\.\s+/];
const MARKS = /\s*[([]\s*(\d+(?:\.\d+)?)\s*marks?\s*[)\]]\s*$/i;

/** Each line of the question, with its labels and marks taken out of the text. */
export function layoutLines(text: string): LayoutLine[] {
  const lines: LayoutLine[] = [];
  let depth = 0;
  text.split("\n").forEach((raw, at) => {
    let rest = raw.trim();
    if (rest === "") {
      return;
    }

    let marks: string | null = null;
    const ending = MARKS.exec(rest);
    if (ending) {
      marks = `(${ending[1]} ${ending[1] === "1" ? "mark" : "marks"})`;
      rest = rest.slice(0, ending.index);
    }

    const labels: string[] = [];
    let level = 0;
    while (level < LEVELS.length) {
      const opening = LEVELS[level].exec(rest);
      level += 1;
      if (opening) {
        labels.push(opening[0].trim());
        rest = rest.slice(opening[0].length);
        depth = level;
      }
    }
    lines.push({ labels, text: rest, depth, marks, at });
  });
  return lines;
}

/** True when the text has parts worth laying out, rather than being one plain question. */
export function hasParts(lines: LayoutLine[]): boolean {
  return lines.some((line) => line.labels.length > 0 || line.marks !== null);
}
