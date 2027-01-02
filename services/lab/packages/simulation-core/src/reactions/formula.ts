/** Reading and writing of chemical formulas such as `Cu(NH3)4^2+`. Pure text helpers. */
const MASS: Readonly<Record<string, number>> = {
  H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.99, Mg: 24.305, Al: 26.982, S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078,
  Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Br: 79.904, Sr: 87.62, Ag: 107.868, I: 126.904, Ba: 137.327, Pb: 207.2,
};
export interface Parsed {
  atoms: Readonly<Record<string, number>>;
  charge: number;
}
const seen = new Map<string, Parsed>();
export function parseFormula(text: string): Parsed {
  const known = seen.get(text);
  if (known) return known;
  const match = /^(.*?)(?:\^(\d*)([+-])|([+-]))?$/.exec(text)!;
  const sign = match[3] ?? match[4];
  const charge = sign ? Number(match[2] || 1) * (sign === '+' ? 1 : -1) : 0;
  const body = match[1]!;
  let at = 0;
  const number = () => {
    const digits = /^\d+/.exec(body.slice(at))?.[0] ?? '';
    at += digits.length;
    return digits ? Number(digits) : 1;
  };
  const group = (): Record<string, number> => {
    const atoms: Record<string, number> = {};
    while (at < body.length && body[at] !== ')') {
      let part: Record<string, number>;
      if (body[at] === '(') {
        at += 1;
        part = group();
        at += 1;
      } else {
        const element = /^[A-Z][a-z]?/.exec(body.slice(at))?.[0];
        if (!element || !(element in MASS)) throw new Error(`Not a formula: ${text}`);
        at += element.length;
        part = { [element]: 1 };
      }
      const n = number();
      for (const [element, count] of Object.entries(part)) atoms[element] = (atoms[element] ?? 0) + count * n;
    }
    return atoms;
  };
  const made = { atoms: group(), charge };
  seen.set(text, made);
  return made;
}
/** g mol-1 */
export const molarMass = (text: string) =>
  Object.entries(parseFormula(text).atoms).reduce((sum, [element, n]) => sum + MASS[element]! * n, 0);

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP: Readonly<Record<string, string>> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '+': '⁺', '-': '⁻' };
const COMPLEX_ION = /\((NH3|OH|C6H5O|CN)\)\d*\^?\d*[+-]$|^(CuCl4|CoCl4|PbCl4)\^/;
/** `Cu(NH3)4^2+` → `[Cu(NH₃)₄]²⁺`. */
export function prettyFormula(text: string): string {
  const match = /^(.*?)(\^\d*[+-]|[+-])?$/.exec(text)!;
  const charge = (match[2] ?? '').replace('^', '');
  const body = match[1]!.replace(/\d/g, (d) => SUB[Number(d)]!);
  const top = [...charge].map((c) => SUP[c]!).join('');
  return COMPLEX_ION.test(text) ? `[${body}]${top}` : body + top;
}
