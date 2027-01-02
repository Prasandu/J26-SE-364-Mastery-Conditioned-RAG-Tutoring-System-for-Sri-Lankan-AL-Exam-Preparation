/**
 * A sum the way a book prints it: "1.8e-5 * 0.1 ** 2" becomes "1.8 x 10^-5 × 0.1^2".
 * ChemText then raises the powers.
 */
export function readableMath(sum: string): string {
  return sum
    .replace(/(\d)[eE]\+?(-?\d+)/g, "$1 x 10^$2")
    .replace(/\s*\*\*\s*/g, "^")
    .replace(/\s*\*\s*/g, " × ")
    .replace(/\blog10\s*\(/g, "log₁₀(")
    .replace(/\bsqrt\s*\(/g, "√(");
}
