/**
 * Glassware shapes, shared by both laboratories: the 2D view draws the silhouette of a profile
 * and the 3D view spins the same profile on a lathe, so the two views cannot drift apart.
 * Units are bench units (about 10 cm); [radius, height] from the base upwards. Illustrative
 * sizes only, never used in a calculation.
 */
export type Point = readonly [number, number];
export interface Profile {
  outer: readonly Point[];
  height: number;
  /** Widest radius: used for spacing on the bench. */
  radius: number;
  mouth: number;
  /** Heights between which the liquid can stand. */
  liquid: readonly [number, number];
  wall: number;
  /** Marks on the glass: first height, last height, number of divisions. */
  scale?: readonly [number, number, number];
}

const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 8): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [Math.max(0, cx + r * Math.cos(a)), cy + r * Math.sin(a)] as const;
  });
const QUARTER = Math.PI / 2;

const make = (
  outer: readonly Point[],
  liquid: readonly [number, number],
  wall = 0.03,
  scale?: readonly [number, number, number],
): Profile => ({
  outer,
  height: Math.max(...outer.map((p) => p[1])),
  radius: Math.max(...outer.map((p) => p[0])),
  mouth: outer.at(-1)![0],
  liquid,
  wall,
  ...(scale ? { scale } : {}),
});

/** Round-bottomed tube with a small lip. */
const tube = (r: number, h: number) =>
  make(
    [...arc(0, r, r, -QUARTER, 0), [r, h - 0.05], [r + 0.03, h - 0.02], [r + 0.03, h]],
    [0.04, h - 0.12],
    0.025,
  );
/** Straight-sided vessel on a flat base with rounded corners. */
const straight = (r: number, h: number, lip = 0.03, scale?: Profile['scale']) =>
  make(
    [
      [0, 0],
      [r - 0.07, 0],
      ...arc(r - 0.07, 0.07, 0.07, -QUARTER, 0, 4),
      [r, h - 0.06],
      [r + lip, h],
    ],
    [0.05, h - 0.1],
    0.03,
    scale,
  );

export const PROFILES = {
  test_tube: tube(0.2, 1.7),
  boiling_tube: tube(0.27, 2),
  gas_collector: make(tube(0.28, 2).outer, [0.04, 1.95], 0.025, [0.5, 1.7, 12]),
  beaker: straight(0.58, 1.25, 0.05, [0.3, 1, 7]),
  measuring_cylinder: make(
    [
      [0, 0],
      [0.36, 0],
      [0.36, 0.07],
      [0.24, 0.13],
      [0.21, 0.2],
      [0.21, 1.78],
      [0.24, 1.85],
    ],
    [0.16, 1.7],
    0.025,
    [0.4, 1.6, 12],
  ),
  conical_flask: make(
    [
      [0, 0],
      [0.52, 0],
      ...arc(0.52, 0.09, 0.09, -QUARTER, 0.35, 5),
      [0.47, 0.5],
      [0.27, 0.98],
      [0.19, 1.14],
      [0.17, 1.24],
      [0.17, 1.44],
      [0.22, 1.5],
    ],
    [0.04, 1.2],
    0.03,
    [0.28, 0.8, 4],
  ),
  volumetric_flask: make(
    [
      [0, 0],
      [0.3, 0],
      ...arc(0.14, 0.46, 0.38, -1, 1.15, 12),
      [0.14, 0.92],
      [0.1, 1.05],
      [0.09, 1.85],
      [0.13, 1.95],
    ],
    [0.04, 1.8],
    0.025,
    [1.5, 1.5, 0],
  ),
  round_flask: make(
    [...arc(0, 0.58, 0.58, -QUARTER, 1.22, 18), [0.17, 1.2], [0.17, 1.6], [0.22, 1.66]],
    [0.05, 1.15],
  ),
  separating_funnel: make(
    [
      [0.035, 0],
      [0.035, 0.42],
      [0.09, 0.44],
      [0.09, 0.6],
      [0.05, 0.64],
      [0.07, 0.72],
      [0.3, 1.12],
      [0.44, 1.5],
      [0.42, 1.76],
      [0.26, 1.96],
      [0.13, 2.04],
      [0.13, 2.18],
    ],
    [0.66, 1.94],
  ),
  burette: make(
    [
      [0.02, 0],
      [0.035, 0.28],
      [0.1, 0.34],
      [0.1, 0.48],
      [0.05, 0.52],
      [0.085, 0.6],
      [0.085, 2.78],
      [0.1, 2.82],
    ],
    [0.58, 2.7],
    0.016,
    [0.78, 2.62, 25],
  ),
  pipette: make(
    [
      [0.012, 0],
      [0.035, 0.24],
      [0.035, 0.86],
      [0.13, 1.02],
      [0.14, 1.34],
      [0.035, 1.5],
      [0.035, 2.36],
    ],
    [0.1, 1.9],
    0.012,
    [1.8, 1.8, 0],
  ),
  dropper: make(
    [
      [0.012, 0],
      [0.03, 0.2],
      [0.055, 0.34],
      [0.055, 0.86],
    ],
    [0.12, 0.8],
    0.012,
  ),
  reagent_bottle: make(
    [
      [0, 0],
      [0.32, 0],
      ...arc(0.32, 0.06, 0.06, -QUARTER, 0, 4),
      [0.38, 0.78],
      ...arc(0.24, 0.78, 0.14, 0, 1.3, 5),
      [0.17, 0.96],
      [0.17, 1.08],
      [0.21, 1.14],
    ],
    [0.04, 0.86],
    0.035,
  ),
  stoppered_bottle: make(
    [
      [0, 0],
      [0.36, 0],
      ...arc(0.36, 0.06, 0.06, -QUARTER, 0, 4),
      [0.42, 0.7],
      [0.3, 0.98],
      [0.15, 1.1],
      [0.15, 1.24],
    ],
    [0.04, 1.08],
  ),
  funnel: make(
    [
      [0.03, 0],
      [0.045, 0.42],
      [0.4, 0.84],
      [0.42, 0.88],
    ],
    [0.44, 0.82],
    0.02,
  ),
  filter_flask: make(
    [
      [0, 0],
      [0.48, 0],
      ...arc(0.48, 0.08, 0.08, -QUARTER, 0.35, 5),
      [0.24, 0.92],
      [0.18, 1.02],
      [0.18, 1.2],
      [0.22, 1.24],
    ],
    [0.04, 0.95],
  ),
  watch_glass: make(
    [
      [0, 0.02],
      [0.22, 0.04],
      [0.42, 0.12],
    ],
    [0.03, 0.1],
    0.02,
  ),
  crucible: make(
    [
      [0, 0],
      [0.18, 0],
      [0.27, 0.14],
      [0.36, 0.44],
    ],
    [0.04, 0.38],
    0.04,
  ),
  mortar: make(
    [
      [0, 0],
      [0.3, 0],
      [0.32, 0.07],
      [0.44, 0.18],
      [0.56, 0.46],
      [0.6, 0.5],
    ],
    [0.14, 0.42],
    0.07,
  ),
  evaporating_dish: make(
    [
      [0, 0],
      [0.2, 0],
      [0.34, 0.1],
      [0.48, 0.3],
      [0.53, 0.33],
    ],
    [0.06, 0.28],
    0.04,
  ),
  trough: straight(0.95, 0.62, 0.05),
  calorimeter: straight(0.55, 1.2, 0.05),
  water_bath: straight(1.02, 0.82, 0.04),
  ice_bath: straight(0.98, 0.78, 0.04),
} satisfies Record<string, Profile>;

export type GlassKind = keyof typeof PROFILES;
export const isGlass = (kind: string): kind is GlassKind => Object.hasOwn(PROFILES, kind);
export const profileOf = (kind: GlassKind): Profile => PROFILES[kind];

/** Radius of the outside of the profile at a height. */
export function radiusAt(profile: Profile, y: number): number {
  const points = profile.outer;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (y <= b[1] && b[1] > a[1])
      return a[0] + ((b[0] - a[0]) * Math.max(0, y - a[1])) / (b[1] - a[1]);
  }
  return points.at(-1)![0];
}

/** Height of the liquid surface for a fill level between 0 and 1. */
export const surfaceOf = (profile: Profile, level: number) =>
  profile.liquid[0] + (profile.liquid[1] - profile.liquid[0]) * Math.min(1, Math.max(0, level));

/** The inside wall between two heights, from the bottom up: what the liquid touches. */
export function innerBetween(profile: Profile, from: number, to: number): Point[] {
  const inset = (y: number) => Math.max(0.008, radiusAt(profile, y) - profile.wall);
  const middle = profile.outer
    .filter(([, y]) => y > from + 0.005 && y < to - 0.005)
    .map(([, y]) => [inset(y), y] as const);
  // Extra samples keep curved walls smooth between profile points.
  const samples = Array.from({ length: 9 }, (_, i) => from + ((to - from) * (i + 1)) / 10).map(
    (y) => [inset(y), y] as const,
  );
  const body = [...middle, ...samples].sort((a, b) => a[1] - b[1]);
  return [[0, from], [inset(from) * 0.9, from], ...body, [inset(to), to]];
}
