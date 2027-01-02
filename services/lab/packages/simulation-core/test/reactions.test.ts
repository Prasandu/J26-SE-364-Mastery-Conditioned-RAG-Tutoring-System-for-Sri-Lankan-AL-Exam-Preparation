import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ACIDS, actVessel, BUBBLED, COMPLEXES, DISPLACEMENTS, emptyVessel, imbalance, METAL_ACID, METAL_IRON, NOT_MODELLED, ONE_WAY, parseFormula, REACTION_SOURCES, REAGENTS, replayVessel, ROASTS,
  SOLIDS, solidsIn, SPECIES, molarMass, prettyFormula, type HeatLevel, type VesselAction, type VesselOutcome, type VesselState,
} from '../src/reactions';
import { calculateHandbook } from '../src/handbookLab';

const add = (reagent: string, amount = 5, strength?: number): VesselAction => ({ type: 'add', reagent, amount, ...(strength === undefined ? {} : { strength }) });
const heat = (to: HeatLevel): VesselAction => ({ type: 'heat', to });
const mix = (...actions: VesselAction[]) => replayVessel('boiling_tube', actions);
const solidIds = (o: VesselOutcome) => solidsIn(o.state).map((s) => s.id);
const gases = (o: VesselOutcome) => o.sights.flatMap((s) => (s.kind === 'gas' ? [s.gas] : []));
const kinds = (o: VesselOutcome) => o.sights.map((s) => s.kind);
const colour = (o: VesselOutcome) => shade(o.looks.at(-1)!.colour);

/** Names a drawn colour the way a student would. */
function shade(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  const hue = span === 0 ? 0 : ((max === r ? ((g - b) / span) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4) * 60 + 360) % 360;
  if (max > 0.9 && span < 0.16) return 'clear';
  if (hue >= 335 || hue < 14) return max > 0.85 && span < 0.55 ? 'pink' : 'red';
  if (hue < 42) return max < 0.72 ? 'brown' : 'orange';
  if (hue < 66) return 'yellow';
  if (hue < 172) return 'green';
  if (hue < 250) return 'blue';
  return hue < 300 ? 'purple' : 'pink';
}

const balanced = (from: object, to: object) => imbalance(from as Record<string, number>, to as Record<string, number>);

describe('chemistry data', () => {
  it.each([...ONE_WAY, ...BUBBLED, ...DISPLACEMENTS, ...METAL_ACID, ...METAL_IRON].map((x) => [x.id, x] as const))('%s is balanced in atoms and charge', (_, rule) => {
    expect(balanced(rule.from, rule.to)).toEqual({});
  });
  it('dry decompositions are balanced', () => {
    for (const x of ROASTS) expect(balanced({ [x.from]: x.n }, x.to)).toEqual({});
  });
  it('precipitates, complexes and acids are made of what their formula says', () => {
    for (const s of SOLIDS) {
      const ions = Object.fromEntries(Object.entries(s.of).map(([id, n]) => (n < 0 ? ['OH-', -n] : [id, n])));
      expect(balanced(ions, s.id === 'Ag2O' ? { Ag2O: 1, H2O: 1 } : { [s.id]: 1 })).toEqual({});
    }
    for (const x of COMPLEXES) expect(balanced({ [x.metal]: 1, [x.ligand]: x.n }, { [x.id]: 1 })).toEqual({});
    for (const f of ACIDS) f.acids.forEach((acid, i) => expect(balanced({ [f.base]: 1, 'H+': i + 1 }, { [acid]: 1 })).toEqual({}));
  });
  it('every shelf reagent is electrically neutral, known to the solver and has a formula', () => {
    for (const x of REAGENTS) {
      const charge = Object.entries(x.gives).reduce((sum, [id, n]) => sum + (id === 'starch' ? 0 : parseFormula(id).charge * n), 0);
      expect([x.id, charge]).toEqual([x.id, 0]);
      for (const id of Object.keys(x.gives)) expect(SPECIES[id]).toBeDefined();
      if (x.formula) expect(molarMass(x.formula)).toBeGreaterThan(1);
      if (x.strengths) expect(x.strengths).toContain(x.usual);
    }
    expect(new Set(REAGENTS.map((x) => x.id)).size).toBe(REAGENTS.length);
  });
  it('every constant names its source, and a fitted constant says what it was fitted to', () => {
    for (const x of [...SOLIDS, ...COMPLEXES, ...ONE_WAY]) expect(REACTION_SOURCES[x.source]).toBeDefined();
    for (const x of COMPLEXES) if (x.source === 'fitted') expect(x.because).toBeTruthy();
    expect(SOLIDS.some((s) => s.source === 'fitted')).toBe(false);
  });
  it('writes formulas the way chemists do', () => {
    expect(['Cu(NH3)4^2+', 'SO4^2-', 'Ca(OH)2', 'FeSCN^2+', 'NH4+', 'CuCl4^2-'].map(prettyFormula)).toEqual(['[Cu(NH₃)₄]²⁺', 'SO₄²⁻', 'Ca(OH)₂', 'FeSCN²⁺', 'NH₄⁺', '[CuCl₄]²⁻']);
  });
});

describe('the result depends on the situation', () => {
  it('finds the pH of acids, bases and their mixtures', () => {
    expect(mix(add('hcl', 10, 0.1)).ph).toBeCloseTo(1, 1);
    expect(mix(add('ethanoic', 10, 0.1)).ph).toBeCloseTo(2.9, 1);
    expect(mix(add('hcl', 10, 0.1), add('naoh', 5, 0.1)).ph).toBeCloseTo(1.48, 1);
    expect(mix(add('hcl', 10, 0.1), add('naoh', 10, 0.1)).ph).toBeCloseTo(7, 1);
    expect(mix(add('hcl', 10, 0.1), add('naoh', 15, 0.1)).ph).toBeCloseTo(12.3, 1);
  });
  it('gives a precipitate with a little ammonia and a deep blue solution with plenty', () => {
    const little = mix(add('copper_sulfate'), add('ammonia', 0.3));
    expect(solidIds(little)).toEqual(['Cu(OH)2']);
    const plenty = actVessel(little.state, add('ammonia', 15));
    expect(solidIds(plenty)).toEqual([]);
    expect(kinds(plenty)).toContain('dissolves');
    expect(colour(plenty)).toBe('blue');
    expect(plenty.equations.map((e) => e.text)).toContain('Cu(OH)₂(s) + 4NH₃(aq) → [Cu(NH₃)₄]²⁺(aq) + 2OH⁻(aq)');
  });
  it('shows the precipitate passing by when all the ammonia goes in at once', () => {
    const o = mix(add('copper_sulfate'), add('ammonia', 15));
    expect(o.sights).toContainEqual({ kind: 'precipitate', formula: 'Cu(OH)₂', word: 'blue', brief: true });
    expect(o.looks.some((l) => l.cloud)).toBe(true);
    expect(o.looks.at(-1)!.cloud).toBeNull();
  });
  it('depends on the order: acid first stops a hydroxide from forming', () => {
    expect(solidIds(mix(add('copper_sulfate'), add('h2so4', 5, 1), add('naoh', 5, 1)))).toEqual([]);
    expect(solidIds(mix(add('copper_sulfate'), add('naoh', 5, 1)))).toEqual(['Cu(OH)2']);
  });
  it('names the reactant that runs out', () => {
    expect(mix(add('barium_chloride', 5), add('sodium_sulfate', 2)).limiting).toEqual([{ used: 'SO₄²⁻', left: 'Ba²⁺' }]);
    expect(mix(add('barium_chloride', 2), add('sodium_sulfate', 5)).limiting).toEqual([{ used: 'Ba²⁺', left: 'SO₄²⁻' }]);
  });
  it('makes as much solid as the limiting reactant allows', () => {
    const o = mix(add('barium_chloride', 5, 0.1), add('sodium_sulfate', 2, 0.1));
    expect(solidsIn(o.state)[0]!.mmol).toBeCloseTo(0.2, 3);
    expect(solidsIn(o.state)[0]!.grams).toBeCloseTo(0.0467, 3);
  });
  it('forms no precipitate when the solutions are too dilute', () => {
    expect(solidIds(mix(add('lead_nitrate', 1, 0.01), add('sodium_chloride', 10, 0.01)))).toEqual([]);
    expect(solidIds(mix(add('lead_nitrate', 5, 0.1), add('sodium_chloride', 10, 0.5)))).toEqual(['PbCl2']);
  });
  it('dissolves lead iodide on boiling and brings it back on cooling', () => {
    const hot = mix(add('lead_nitrate', 1, 0.01), add('potassium_iodide', 15, 0.01), heat('boil'));
    expect(solidIds(hot)).toEqual([]);
    expect(solidIds(actVessel(hot.state, heat('room')))).toEqual(['PbI2']);
  });
  it('turns limewater milky, then clear again with more carbon dioxide', () => {
    const gas: VesselAction = { type: 'bubble', gas: 'CO2' };
    const milky = mix(add('limewater', 10), gas);
    expect(solidIds(milky)).toEqual(['CaCO3']);
    expect(solidIds(mix(add('limewater', 10), ...Array<VesselAction>(7).fill(gas)))).toEqual([]);
  });
  it('needs warm ethanedioate for manganate(VII) and acid for dichromate', () => {
    const cold = [add('sodium_ethanedioate', 10), add('h2so4', 5, 1)];
    expect(colour(mix(...cold, add('potassium_manganate', 2)))).toMatch(/purple|pink/);
    expect(colour(mix(...cold, heat('warm'), add('potassium_manganate', 2)))).toBe('clear');
    expect(colour(mix(add('potassium_dichromate'), add('ethanol', 1, 5), heat('warm')))).toBe('orange');
    expect(colour(mix(add('potassium_dichromate'), add('h2so4', 5, 2), add('ethanol', 1, 5), heat('warm')))).toBe('green');
  });
  it('leaves manganate(VII) pink only when it is in excess', () => {
    const iron = [add('iron2_sulfate', 10, 0.05), add('h2so4', 5, 1)];
    expect(colour(mix(...iron, add('potassium_manganate', 4, 0.02)))).not.toMatch(/purple|pink/);
    expect(colour(mix(...iron, add('potassium_manganate', 5.2, 0.02)))).toMatch(/purple|pink|red/);
  });
  it('warms by the amount the published enthalpies give', () => {
    const o = mix(add('hcl', 10, 1), add('naoh', 10, 1));
    // 0.010 mol of water at -55.83 kJ/mol in 20 cm3.
    expect(o.heat).toBeCloseTo(558.3 / (20 * 4.18), 1);
    expect(mix(add('hcl', 10, 0.1), add('naoh', 10, 0.1)).heat).toBeCloseTo(0.67, 1);
  });
  it('says the heat is unknown instead of guessing it', () => {
    expect(mix(add('copper_sulfate'), add('naoh', 5, 1)).heat).toBeNull();
  });
  it('dissolves magnesium in acid, leaves some when acid runs out and leaves copper alone', () => {
    expect(kinds(mix(add('hcl', 10, 1), add('metal_mg', 0.05)))).toContain('metal_used');
    expect(kinds(mix(add('hcl', 5, 0.1), add('metal_mg', 0.1)))).toContain('metal_left');
    expect(mix(add('hcl', 10, 1), add('metal_cu', 0.1)).sights).toEqual([{ kind: 'none' }]);
  });
  it('tests the gas that is really there', () => {
    const acid = mix(add('sodium_carbonate'), add('hcl', 10, 1));
    expect(actVessel(acid.state, { type: 'test', test: 'limewater' }).sights).toEqual([{ kind: 'test', test: 'limewater', result: 'milky' }]);
    expect(actVessel(acid.state, { type: 'test', test: 'burning_splint' }).sights).toEqual([{ kind: 'test', test: 'burning_splint', result: 'goes_out' }]);
    const ammonia = mix(add('ammonium_chloride', 5, 1), add('naoh', 5, 1), heat('boil'));
    expect(actVessel(ammonia.state, { type: 'test', test: 'red_litmus' }).sights).toEqual([{ kind: 'test', test: 'red_litmus', result: 'blue' }]);
  });
  it('refuses what a school laboratory would not allow, and changes nothing', () => {
    const acid = mix(add('hcl', 10, 1));
    for (const [state, action, error] of [
      [acid.state, add('metal_na', 0.05), 'reactions.error.danger_metal'],
      [mix(add('water', 20)).state, add('metal_na', 1), 'reactions.error.much_metal'],
      [acid.state, add('water', 39), 'reactions.error.full'],
      [acid.state, add('water', -1), 'reactions.error.amount'],
      [acid.state, add('hcl', 1, 3), 'reactions.error.amount'],
      [acid.state, add('nothing'), 'reactions.error.unknown'],
      [acid.state, heat('roast'), 'reactions.error.roast_wet'],
      [emptyVessel('beaker'), heat('boil'), 'reactions.error.empty'],
    ] as [VesselState, VesselAction, string][]) {
      const o = actVessel(state, action);
      expect(o.error).toBe(error);
      expect(o.state).toBe(state);
    }
  });
  it('says so when substances react in a way it does not work out', () => {
    expect(mix(add('silver_nitrate'), add('sodium_thiosulfate')).notModelled).toEqual([['Ag⁺', 'S₂O₃²⁻']]);
    expect(NOT_MODELLED.length).toBeGreaterThan(20);
  });
  it('gives the same result for the same actions, and never changes its input', () => {
    const actions = [add('copper_sulfate'), add('ammonia', 2), heat('warm'), add('hcl', 3, 2)];
    const state = mix(actions[0]!).state;
    const before = JSON.stringify(state);
    actVessel(state, actions[1]!);
    expect(JSON.stringify(state)).toBe(before);
    expect(JSON.stringify(mix(...actions))).toBe(JSON.stringify(mix(...actions)));
  });
});

/* ---------- agreement with the practicals ---------- */

interface Stored { experimentNumber: number; outcomes: { sampleId: string; testId: string; solutionColour: string; precipitateColour?: string | null; visual: string }[] }
const stored = ['handbook21-30', 'handbook31-45'].flatMap((f) => JSON.parse(readFileSync(join(__dirname, `../../../content/experiments/teaching/${f}.v1.json`), 'utf8')) as Stored[]);
const LIKE: Readonly<Record<string, readonly string[]>> = {
  clear: ['clear'], pale_blue: ['blue', 'clear'], blue: ['blue'], deep_blue: ['blue'], green: ['green'], pale_green: ['green', 'clear'], blue_green: ['green', 'blue'], yellow: ['yellow', 'green', 'orange'], pale_yellow: ['yellow', 'clear'],
  orange: ['orange', 'yellow', 'red'], pale_orange: ['orange', 'yellow'], red: ['red', 'pink'], blood_red: ['red'], pink: ['pink', 'red'], pale_pink: ['pink', 'clear'], purple: ['purple', 'pink', 'blue'], brown: ['brown', 'orange'], pale_brown: ['brown', 'orange'], dark_brown: ['brown'],
};
const SOLID_LIKE: Readonly<Record<string, readonly string[]>> = {
  white: ['white', 'off_white', 'silver'], pale_blue: ['blue'], blue: ['blue'], green: ['green', 'grey_green', 'blue_green'], pale_green: ['green', 'grey_green'], brown: ['red_brown', 'brown'], dark_brown: ['red_brown', 'brown'], pale_brown: ['red_brown', 'brown', 'off_white'],
  orange: ['orange', 'red_brown'], yellow: ['yellow', 'orange', 'pale_yellow'], grey: ['grey', 'silver'], black: ['black', 'grey', 'brown'], pink: ['pink'],
};
const METAL_ION: Readonly<Record<string, string>> = { copper: 'copper_sulfate', nickel: 'nickel_sulfate', cobalt: 'cobalt_chloride', iron_ii: 'iron2_sulfate', iron_iii: 'iron3_chloride', chromium: 'chromium_sulfate' };
const acidified = (reagent: string, strength: number) => [add(reagent, 2, strength), add('h2so4', 5, 2)];
const RECIPES: Readonly<Record<number, (sample: string, test: string) => VesselAction[] | null>> = {
  21: (s, t) => [add(METAL_ION[s]!, 3), t === 'chloride' ? add('hcl', 12, 10) : add('ammonia', t === 'limited_ammonia' ? 0.2 : 20, t === 'limited_ammonia' ? 2 : 10)],
  23: (s, t) => [add(METAL_ION[s]!, 3, 0.05), t.includes('hydroxide') ? add('naoh', t.startsWith('excess') ? 15 : s === 'iron_iii' ? 2 : 0.5, t.startsWith('excess') ? 2 : 1) : add('ammonia', t.startsWith('excess') ? 20 : s === 'iron_iii' ? 2 : 0.25, t.startsWith('excess') ? 10 : 2)],
  24: (s, t) => (s === 'ethyne' ? null : [...(t === 'bromine' ? [add('bromine_water', 5, 0.01)] : t === 'acid_permanganate' ? [add('potassium_manganate', 2, 0.001), add('h2so4')] : [add('potassium_manganate', 5, 0.005), add('naoh', 2)]), ...Array<VesselAction>(4).fill({ type: 'bubble', gas: 'C2H4' })]),
  25: (s, t) => [...(t === 'litmus' ? [add('litmus', 4)] : t === 'carbonate' ? [add('sodium_carbonate')] : t === 'dichromate' ? acidified('potassium_dichromate', 0.02) : acidified('potassium_manganate', 0.001)), add(s === 'ethanol' ? 'ethanol' : 'propan2ol', 2, 5), ...(t === 'dichromate' ? [heat('warm')] : [])],
  26: (_, t) => [add('phenol', 5, 0.05), t === 'bromine' ? add('bromine_water', 14, 0.05) : t === 'carbonate' ? add('sodium_carbonate') : add('iron3_chloride', 1, 0.05)],
  27: (s, t) => {
    const sample = { ethanal: 'ethanal', propanone: 'propanone' }[s];
    if (!sample) return null;
    return [...(t === 'dnph' ? [add('dnph')] : t === 'tollens' ? [add('silver_nitrate'), add('ammonia', 3)] : acidified('potassium_dichromate', 0.02)), add(sample, 1, 1), ...(t === 'dnph' ? [] : [heat('warm')])];
  },
  28: (s, t) => [
    ...(t === 'carbonate' ? [add('sodium_carbonate')] : t === 'hydroxide' ? [add('naoh', 10, 1)] : t === 'permanganate' ? acidified('potassium_manganate', 0.001) : [add('silver_nitrate'), add('ammonia', 5)]),
    s === 'benzoic' ? add('benzoic_acid', 0.5) : add(s, t === 'tollens' ? 0.5 : 5, t === 'tollens' && s === 'methanoic' ? 0.5 : 1), ...(t === 'tollens' ? [heat('warm')] : []),
  ],
  35: (s) => [s === 'water' ? add('water', 10) : s === 'ammonium_acetate' ? add('water', 1) : add({ sodium_acetate: 'sodium_ethanoate' }[s] ?? s, 10), add('universal', 4)],
  39: (s, t) => [add({ zinc: 'zinc_sulfate', iron_ii: 'iron2_sulfate', copper_ii: 'copper_sulfate', lead_ii: 'lead_nitrate', magnesium_ii: 'magnesium_sulfate', sodium_i: 'sodium_sulfate' }[t]!, 10), add(`metal_${{ copper: 'cu', lead: 'pb', magnesium: 'mg', iron: 'fe' }[s]}`, 0.3)],
};
const CASES = stored.flatMap((d) => d.outcomes.flatMap((o) => {
  const recipe = RECIPES[d.experimentNumber]?.(o.sampleId, o.testId);
  return recipe && !(o.sampleId === 'ammonium_acetate') ? [[`${d.experimentNumber} ${o.sampleId} ${o.testId}`, recipe, o] as const] : [];
}));

describe('agreement with the handbook practicals', () => {
  it('covers the wet tests of nine practicals', () => expect(CASES.length).toBeGreaterThan(75));
  it.each(CASES)('%s', (name, recipe, want) => {
    const o = mix(...recipe);
    expect(o.error).toBeNull();
    const look = o.looks.at(-1)!;
    const solids = solidsIn(o.state).filter((s) => s.form !== 'metal');
    const seen = look.mirror ? 'silver_mirror' : o.state.coating ? 'metal_coating' : o.looks.some((l) => l.fizz > 0) && gases(o).length ? 'bubbles' : solids.length ? 'precipitate' : 'none';
    // Benzoic acid is a solid that is only partly used up in the tests with no reaction.
    if (!/benzoic (permanganate|tollens|carbonate)/.test(name)) expect(seen).toBe(want.visual);
    if (want.visual === 'precipitate') expect(SOLID_LIKE[want.precipitateColour!]).toContain(solids[0]!.word);
    // Litmus stays purple: the stored result says only that it does not change. Iron(II) is faintly green.
    else if (/litmus/.test(name)) expect(o.ph).toBeCloseTo(7, 1);
    else if (want.visual !== 'silver_mirror' && !/benzoic|iron lead_ii/.test(name)) expect(LIKE[want.solutionColour]).toContain(shade(look.colour));
  });

  it('Experiment 11: anions', () => {
    expect(solidIds(mix(add('sodium_sulfate'), add('hcl', 2, 1), add('barium_chloride')))).toEqual(['BaSO4']);
    expect(gases(mix(add('sodium_carbonate'), add('hcl', 5, 1)))).toEqual(['CO2']);
    expect(gases(mix(add('sodium_nitrite', 5, 0.5), add('hcl', 5, 1)))).toContain('NO2');
    expect(kinds(mix(add('sodium_thiosulfate'), add('hcl', 5, 1)))).toContain('cloudy_sulfur');
  });
  it('Experiment 13: silver halides and ammonia, chlorine water and chloroform', () => {
    const silver = (salt: string, ammonia: number) => solidIds(mix(add(salt, 1), add('silver_nitrate', 1), add('ammonia', 20, ammonia)));
    expect(silver('sodium_chloride', 1)).toEqual([]);
    expect(silver('potassium_bromide', 0.5)).toEqual(['AgBr']);
    expect(silver('potassium_bromide', 10)).toEqual([]);
    expect(silver('potassium_iodide', 10)).toEqual(['AgI']);
    const layer = (salt: string) => kinds(mix(add(salt, 3), add('chlorine_water', 2), add('chloroform', 3)));
    expect(layer('potassium_bromide')).toContain('organic_orange');
    expect(layer('potassium_iodide')).toContain('organic_violet');
    expect(layer('sodium_chloride')).toEqual(['none']);
  });
  it('Experiment 16: the solubility table, wherever the shelf has both salts', () => {
    const cations = { 'Mg2+': 'magnesium_chloride', 'Ca2+': 'calcium_chloride', 'Sr2+': 'strontium_chloride', 'Ba2+': 'barium_chloride' };
    const anions = { 'CO3^2-': 'sodium_carbonate', 'SO4^2-': 'sodium_sulfate', 'CrO4^2-': 'potassium_chromate', 'NO3-': 'sodium_nitrate', 'I-': 'potassium_iodide', 'OH-': 'naoh' };
    const differ: string[] = [];
    for (const [cation, a] of Object.entries(cations))
      for (const [anion, b] of Object.entries(anions)) {
        const word = calculateHandbook(16, { cation, anion_salt: anion }).observation.split('_').at(-1);
        const falls = solidIds(mix(add(a, 5, 0.1), add(b, 5, 0.1))).length > 0;
        if ((word === 'aq' && falls) || (word === 'IS' && !falls)) differ.push(`${cation} ${anion}`);
      }
    expect(differ).toEqual([]);
  });
  it('Experiment 33: the iron(III) thiocyanate equilibrium shifts as the handbook describes', () => {
    const start = [add('iron3_chloride', 5, 0.005), add('potassium_thiocyanate', 5, 0.001)];
    const depth = (...more: VesselAction[]) => mix(...start, ...more).looks.at(-1)!.depth;
    const control = depth(add('water', 1));
    expect(depth(add('iron3_chloride', 1, 0.1))).toBeGreaterThan(control);
    expect(depth(add('potassium_thiocyanate', 1, 0.1))).toBeGreaterThan(control);
    expect(depth(add('naoh', 5, 1))).toBeLessThan(control);
  });
  it('Experiment 36 and 44: indicators change at the right volume of titrant', () => {
    const pink = (o: VesselOutcome) => o.looks.at(-1)!.depth > 0.12;
    const vinegar = (v: number) => mix(add('ethanoic', 10, 0.1), add('phenolphthalein', 3), add('naoh', v, 0.1));
    expect(pink(vinegar(9.9))).toBe(false);
    expect(pink(vinegar(10.1))).toBe(true);
    const carbonate = (v: number, indicator: string) => colour(mix(add('sodium_carbonate', 5, 0.1), add(indicator, 3), add('hcl', v, 0.1)));
    expect(carbonate(2, 'phenolphthalein')).toBe('pink');
    expect(carbonate(5.5, 'phenolphthalein')).toBe('clear');
    expect(carbonate(8, 'methyl_orange')).toMatch(/yellow|orange/);
    expect(carbonate(11, 'methyl_orange')).toMatch(/red|pink/);
  });
});
