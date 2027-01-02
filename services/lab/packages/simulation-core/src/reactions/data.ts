/**
 * Chemistry data for the reaction engine: what is known, with where it was read.
 * No rule here says "these two bottles give this result". The solver works the result out from
 * amounts, so every mixture, order and quantity has its own outcome.
 *
 * `source: 'fitted'` marks a constant for which no published value was found. Its size was chosen
 * so that the observation named beside it comes out; it must not be quoted as a measured value.
 */
export const REACTION_SOURCES = {
  ksp: { title: 'OpenStax Chemistry 2e, Appendix J', url: 'https://openstax.org/books/chemistry-2e/pages/j-solubility-products' },
  ksp2: { title: 'LibreTexts, Table E3 Solubility constants', url: 'https://chem.libretexts.org/Ancillary_Materials/Reference/Reference_Tables/Equilibrium_Constants/E3._Solubility_Constants_for_Compounds_at_25C' },
  ksp3: { title: 'UMass Amherst, solubility product constants', url: 'https://owl.oit.umass.edu/departments/Chemistry/appendix/ksp.html' },
  kf: { title: 'OpenStax Chemistry 2e, Appendix K', url: 'https://openstax.org/books/chemistry-2e/pages/k-formation-constants-for-complex-ions' },
  kf2: { title: 'LibreTexts, Table E4 Complex ion formation constants', url: 'https://chem.libretexts.org/Ancillary_Materials/Reference/Reference_Tables/Equilibrium_Constants/E4%3A_Complex_Ion_Formation_Constants' },
  ka: { title: 'OpenStax Chemistry 2e, Appendix H', url: 'https://openstax.org/books/chemistry-2e/pages/h-ionization-constants-of-weak-acids' },
  kb: { title: 'OpenStax Chemistry 2e, Appendix I', url: 'https://openstax.org/books/chemistry-2e/pages/i-ionization-constants-of-weak-bases' },
  ions: { title: 'OpenStax Chemistry 2e, 14.4 Hydrolysis of salts', url: 'https://openstax.org/books/chemistry-2e/pages/14-4-hydrolysis-of-salts' },
  e0: { title: 'OpenStax Chemistry 2e, Appendix L', url: 'https://openstax.org/books/chemistry-2e/pages/l-standard-electrode-half-cell-potentials' },
  heat: { title: 'OpenStax Chemistry 2e, Appendix G', url: 'https://openstax.org/books/chemistry-2e/pages/g-standard-thermodynamic-properties-for-selected-substances' },
  indicator: { title: 'Wikipedia, pH indicator', url: 'https://en.wikipedia.org/wiki/PH_indicator' },
  chromate: { title: 'Wikipedia, Chromate and dichromate', url: 'https://en.wikipedia.org/wiki/Chromate_and_dichromate' },
  phenol: { title: 'Wikipedia, Phenol', url: 'https://en.wikipedia.org/wiki/Phenol' },
  benzoic: { title: 'Wikipedia, Benzoic acid', url: 'https://en.wikipedia.org/wiki/Benzoic_acid' },
  co2: { title: 'Wikipedia, Carbon dioxide', url: 'https://en.wikipedia.org/wiki/Carbon_dioxide' },
  lead_iodide: { title: 'Wikipedia, Lead(II) iodide', url: 'https://en.wikipedia.org/wiki/Lead(II)_iodide' },
  copper: { title: 'Chemguide, Copper', url: 'https://www.chemguide.co.uk/inorganic/transition/copper.html' },
  iron: { title: 'Chemguide, Iron', url: 'https://www.chemguide.co.uk/inorganic/transition/iron.html' },
  cobalt: { title: 'Chemguide, Cobalt', url: 'https://www.chemguide.co.uk/inorganic/transition/cobalt.html' },
  chromium: { title: 'Chemguide, Chromium', url: 'https://www.chemguide.co.uk/inorganic/transition/chromium.html' },
  manganese: { title: 'Chemguide, Manganese', url: 'https://www.chemguide.co.uk/inorganic/transition/manganese.html' },
  lead: { title: 'Chemguide, Lead(II) ions', url: 'https://www.chemguide.co.uk/inorganic/group4/lead.html' },
  halides: { title: 'Chemguide, Testing for halide ions', url: 'https://www.chemguide.co.uk/inorganic/group7/testing.html' },
  water1: { title: 'Chemguide, Group 1 and water', url: 'https://www.chemguide.co.uk/inorganic/group1/reacth2o.html' },
  water2: { title: 'Chemguide, Group 2 and water', url: 'https://www.chemguide.co.uk/inorganic/group2/reacth2o.html' },
  handbook: { title: 'NIE Chemistry Practical Handbook (2018)', url: '' },
  fitted: { title: 'Chosen to reproduce the stated observation', url: '' },
} as const;
export type SourceId = keyof typeof REACTION_SOURCES;

export type Amounts = Readonly<Record<string, number>>;
export interface Species {
  /** What the species is made of, counted in conserved components. H is proton excess: OH- is H:-1. */
  of: Amounts;
  /** Standard enthalpy of formation, kJ/mol (Appendix G). Missing means it was not listed. */
  heat?: number;
  /** Colour seen at concentration `at`, mol dm-3. More dilute is paler, more concentrated deeper. */
  colour?: string;
  at?: number;
}

const ion = (name: string, heat?: number, colour?: string, at?: number): [string, Species] => [
  name,
  { of: { [name]: 1 }, ...(heat === undefined ? {} : { heat }), ...(colour ? { colour, at: at! } : {}) },
];
/** Conserved components; each is also a species of its own. */
const BASE: readonly [string, Species][] = [
  ['H+', { of: { 'H+': 1 }, heat: 0 }],
  ion('Na+', -240.1), ion('K+', -252.4), ion('Mg^2+', -466.9), ion('Ca^2+', -542.96), ion('Sr^2+', -545.8), ion('Ba^2+', -537.6),
  ion('Al^3+', -531), ion('Zn^2+', -153.9), ion('Ag+', 105.6), ion('Pb^2+', -1.7),
  ion('Cu^2+', 64.77, '#63b9ee', 0.1), ion('Ni^2+', -64, '#86cf93', 0.1), ion('Co^2+', -67.4, '#f094b6', 0.1),
  ion('Fe^2+', -89.1, '#bfe3b4', 0.15), ion('Fe^3+', -48.5, '#e9b94c', 0.06), ion('Cr^3+', undefined, '#6f8fa8', 0.05), ion('Mn^2+', -220.8, '#fae3ea', 0.5),
  ion('NH3'), ion('Cl-', -167.2), ion('Br-', -120.9), ion('I-', -55.19), ion('NO3-', -205), ion('SO4^2-', -909.3),
  ion('CO3^2-', -677.1), ion('SO3^2-'), ion('S2O3^2-', -648.5), ion('S4O6^2-'), ion('NO2-'), ion('SCN-'), ion('C2O4^2-'), ion('IO3-'),
  ion('CH3COO-'), ion('HCOO-'), ion('C6H5COO-'), ion('C6H5O-'),
  ion('CrO4^2-', undefined, '#f4da2c', 0.008), ion('MnO4-', -541.4, '#8a2aa3', 0.0004),
  ion('I2', undefined, '#b5651f', 0.002), ion('Br2', undefined, '#ef9636', 0.012), ion('Cl2', undefined, '#dcea9c', 0.05),
  ion('H2O2'), ion('C2H5OH'), ion('C3H7OH'), ion('CH3CHO'), ion('CH3COCH3'), ion('C6H6N4O4', undefined, '#f6d879', 0.02), ion('starch'),
];
/** Species made from components by an equilibrium the solver evaluates. */
export const SPECIES: Readonly<Record<string, Species>> = Object.fromEntries([
  ...BASE,
  ['H2O', { of: {}, heat: -285.83 }],
  ['OH-', { of: { 'H+': -1 }, heat: -230 }],
  ['NH4+', { of: { NH3: 1, 'H+': 1 }, heat: -132.5 }],
  ['HCO3-', { of: { 'CO3^2-': 1, 'H+': 1 }, heat: -691.11 }],
  ['H2CO3', { of: { 'CO3^2-': 1, 'H+': 2 } }],
  ['HSO3-', { of: { 'SO3^2-': 1, 'H+': 1 } }],
  ['H2SO3', { of: { 'SO3^2-': 1, 'H+': 2 } }],
  ['HSO4-', { of: { 'SO4^2-': 1, 'H+': 1 } }],
  ['HC2O4-', { of: { 'C2O4^2-': 1, 'H+': 1 } }],
  ['H2C2O4', { of: { 'C2O4^2-': 1, 'H+': 2 } }],
  ['HNO2', { of: { 'NO2-': 1, 'H+': 1 } }],
  ['CH3COOH', { of: { 'CH3COO-': 1, 'H+': 1 } }],
  ['HCOOH', { of: { 'HCOO-': 1, 'H+': 1 } }],
  ['C6H5COOH', { of: { 'C6H5COO-': 1, 'H+': 1 } }],
  ['C6H5OH', { of: { 'C6H5O-': 1, 'H+': 1 } }],
  // Two HCrO4- are the same as one dichromate and one water, so this is how dichromate is counted.
  ['HCrO4-', { of: { 'CrO4^2-': 1, 'H+': 1 }, colour: '#f08a1f', at: 0.012 }],
  ['Cr2O7^2-', { of: { 'CrO4^2-': 2, 'H+': 2 }, heat: -1490.3 }],
] as [string, Species][]);

/** Acids of each base, strongest proton last: `ka[0]` is the last proton to leave. */
export interface AcidFamily {
  base: string;
  acids: readonly string[];
  /** Ka for losing a proton from acids[i]. */
  ka: readonly number[];
  source: SourceId;
}
export const KW = 1e-14;
export const ACIDS: readonly AcidFamily[] = [
  { base: 'NH3', acids: ['NH4+'], ka: [KW / 1.8e-5], source: 'kb' },
  { base: 'CO3^2-', acids: ['HCO3-', 'H2CO3'], ka: [4.7e-11, 4.3e-7], source: 'ka' },
  { base: 'SO3^2-', acids: ['HSO3-', 'H2SO3'], ka: [6.4e-8, 1.6e-2], source: 'ka' },
  { base: 'SO4^2-', acids: ['HSO4-'], ka: [1.2e-2], source: 'ka' },
  { base: 'C2O4^2-', acids: ['HC2O4-', 'H2C2O4'], ka: [6.1e-5, 6e-2], source: 'ka' },
  { base: 'NO2-', acids: ['HNO2'], ka: [4.6e-4], source: 'ka' },
  { base: 'CH3COO-', acids: ['CH3COOH'], ka: [1.8e-5], source: 'ka' },
  { base: 'HCOO-', acids: ['HCOOH'], ka: [1.8e-4], source: 'ka' },
  { base: 'C6H5COO-', acids: ['C6H5COOH'], ka: [10 ** -4.202], source: 'benzoic' },
  { base: 'C6H5O-', acids: ['C6H5OH'], ka: [10 ** -9.95], source: 'phenol' },
  { base: 'CrO4^2-', acids: ['HCrO4-'], ka: [10 ** -5.9], source: 'chromate' },
];

export interface Complex {
  id: string;
  metal: string;
  /** A component, or 'OH-'. */
  ligand: string;
  n: number;
  /** Overall formation constant. */
  beta: number;
  source: SourceId;
  /** The observation a fitted constant reproduces. */
  because?: string;
  colour?: string;
  at?: number;
  /** Present, but too minor to report as a product. */
  quiet?: boolean;
}
export const COMPLEXES: readonly Complex[] = [
  { id: 'Cu(NH3)4^2+', metal: 'Cu^2+', ligand: 'NH3', n: 4, beta: 1.7e13, source: 'kf', colour: '#2346b8', at: 0.03 },
  { id: 'Ni(NH3)6^2+', metal: 'Ni^2+', ligand: 'NH3', n: 6, beta: 2e8, source: 'kf', colour: '#4f74dd', at: 0.05 },
  { id: 'Co(NH3)6^2+', metal: 'Co^2+', ligand: 'NH3', n: 6, beta: 1e8, source: 'fitted', because: 'NIE Experiment 21: the precipitate dissolves in excess ammonia to a yellow-brown mixture.', colour: '#9c5630', at: 0.02 },
  { id: 'Zn(NH3)4^2+', metal: 'Zn^2+', ligand: 'NH3', n: 4, beta: 7.8e8, source: 'kf2' },
  { id: 'Ag(NH3)2+', metal: 'Ag+', ligand: 'NH3', n: 2, beta: 1.7e7, source: 'kf' },
  { id: 'Zn(OH)4^2-', metal: 'Zn^2+', ligand: 'OH-', n: 4, beta: 2e20, source: 'kf2' },
  { id: 'Al(OH)4-', metal: 'Al^3+', ligand: 'OH-', n: 4, beta: 2.5e31, source: 'fitted', because: 'Aluminium hydroxide dissolves in excess alkali but not in ammonia.' },
  { id: 'Cr(OH)4-', metal: 'Cr^3+', ligand: 'OH-', n: 4, beta: 7.5e29, source: 'fitted', because: 'NIE Experiment 23: the precipitate dissolves in excess sodium hydroxide to a green solution.', colour: '#2f9455', at: 0.03 },
  { id: 'Pb(OH)3-', metal: 'Pb^2+', ligand: 'OH-', n: 3, beta: 4e14, source: 'fitted', because: 'Chemguide: lead(II) hydroxide dissolves in excess sodium hydroxide to a colourless solution.' },
  { id: 'FeSCN^2+', metal: 'Fe^3+', ligand: 'SCN-', n: 1, beta: 890, source: 'kf', colour: '#b3202c', at: 0.0006 },
  { id: 'CuCl4^2-', metal: 'Cu^2+', ligand: 'Cl-', n: 4, beta: 0.016, source: 'fitted', because: 'Chemguide: concentrated hydrochloric acid turns copper(II) green then yellow; water reverses it.', colour: '#d3cf2e', at: 0.03 },
  { id: 'CoCl4^2-', metal: 'Co^2+', ligand: 'Cl-', n: 4, beta: 0.016, source: 'fitted', because: 'Chemguide: concentrated hydrochloric acid turns pink cobalt(II) blue; water reverses it.', colour: '#2450cf', at: 0.02 },
  { id: 'PbCl4^2-', metal: 'Pb^2+', ligand: 'Cl-', n: 4, beta: 250, source: 'fitted', because: 'Chemguide: lead(II) chloride dissolves in excess concentrated hydrochloric acid.' },
  { id: 'Fe(C6H5O)^2+', metal: 'Fe^3+', ligand: 'C6H5O-', n: 1, beta: 1e9, source: 'fitted', because: 'NIE Experiment 26: phenol gives a violet colour with iron(III) chloride.', colour: '#6a2c9c', at: 0.0015 },
  { id: 'AlOH^2+', metal: 'Al^3+', ligand: 'OH-', n: 1, beta: 1.4e-5 / KW, source: 'ions', quiet: true },
  { id: 'FeOH^2+', metal: 'Fe^3+', ligand: 'OH-', n: 1, beta: 10 ** -2.74 / KW, source: 'ions', quiet: true, colour: '#dd9c34', at: 0.05 },
  { id: 'CuOH+', metal: 'Cu^2+', ligand: 'OH-', n: 1, beta: 10 ** -6.3 / KW, source: 'ions', quiet: true, colour: '#63b9ee', at: 0.1 },
  { id: 'ZnOH+', metal: 'Zn^2+', ligand: 'OH-', n: 1, beta: 10 ** -9.6 / KW, source: 'ions', quiet: true },
];

export type ColourWord = 'white' | 'cream' | 'yellow' | 'orange' | 'red' | 'red_brown' | 'brown' | 'black' | 'grey' | 'green' | 'grey_green' | 'blue' | 'pink' | 'off_white' | 'silver' | 'blue_green' | 'pale_yellow';
export interface Solid {
  id: string;
  of: Amounts;
  ksp: number;
  colour: string;
  word: ColourWord;
  heat?: number;
  source: SourceId;
  /** Solubility-product growth from 25 °C to 100 °C, as a power of ten. */
  hot?: number;
}
const solid = (id: string, of: Amounts, ksp: number, colour: string, word: ColourWord, source: SourceId = 'ksp', more: Partial<Solid> = {}): Solid => ({ id, of, ksp, colour, word, source, ...more });
const hydroxide = (metal: string, n: number, ksp: number, colour: string, word: ColourWord, source: SourceId = 'ksp', more: Partial<Solid> = {}) =>
  solid(`${metal.replace(/\^.*|\+/g, '')}(OH)${n}`, { [metal]: 1, 'H+': -n }, ksp, colour, word, source, more);
export const SOLIDS: readonly Solid[] = [
  solid('AgCl', { 'Ag+': 1, 'Cl-': 1 }, 1.6e-10, '#f7f8f9', 'white', 'ksp', { heat: -127 }),
  solid('AgBr', { 'Ag+': 1, 'Br-': 1 }, 5e-13, '#f4eecb', 'cream'),
  solid('AgI', { 'Ag+': 1, 'I-': 1 }, 1.5e-16, '#f1e58a', 'yellow'),
  solid('Ag2CO3', { 'Ag+': 2, 'CO3^2-': 1 }, 8.1e-12, '#f3edbd', 'pale_yellow'),
  solid('Ag2CrO4', { 'Ag+': 2, 'CrO4^2-': 1 }, 9e-12, '#8f2c20', 'red_brown'),
  solid('Ag2O', { 'Ag+': 2, 'H+': -2 }, 2e-8 ** 2, '#5b3a26', 'brown'),
  solid('Ag2SO4', { 'Ag+': 2, 'SO4^2-': 1 }, 1.2e-5, '#f7f8f9', 'white', 'ksp2'),
  solid('PbCl2', { 'Pb^2+': 1, 'Cl-': 2 }, 1.6e-5, '#f7f8f9', 'white', 'ksp', { heat: -359.4, hot: 1.5 }),
  solid('PbBr2', { 'Pb^2+': 1, 'Br-': 2 }, 4.6e-6, '#f6f4ec', 'white'),
  solid('PbI2', { 'Pb^2+': 1, 'I-': 2 }, 1.4e-8, '#f6cf1b', 'yellow', 'ksp', { hot: Math.log10((4.1 / 0.76) ** 3) }),
  solid('PbSO4', { 'Pb^2+': 1, 'SO4^2-': 1 }, 1.3e-8, '#f7f8f9', 'white'),
  solid('PbCO3', { 'Pb^2+': 1, 'CO3^2-': 1 }, 1.5e-15, '#f7f8f9', 'white'),
  solid('PbCrO4', { 'Pb^2+': 1, 'CrO4^2-': 1 }, 2e-16, '#f5b90f', 'yellow'),
  solid('BaSO4', { 'Ba^2+': 1, 'SO4^2-': 1 }, 1.08e-10, '#fafbfc', 'white', 'ksp2', { heat: -1473.2 }),
  solid('BaCO3', { 'Ba^2+': 1, 'CO3^2-': 1 }, 1.6e-9, '#f7f8f9', 'white'),
  solid('BaCrO4', { 'Ba^2+': 1, 'CrO4^2-': 1 }, 8.5e-11, '#f4e36b', 'yellow'),
  solid('BaC2O4', { 'Ba^2+': 1, 'C2O4^2-': 1 }, 1.1e-7, '#f7f8f9', 'white'),
  solid('BaSO3', { 'Ba^2+': 1, 'SO3^2-': 1 }, 5e-10, '#f7f8f9', 'white', 'ksp2'),
  solid('SrSO4', { 'Sr^2+': 1, 'SO4^2-': 1 }, 3.2e-7, '#f7f8f9', 'white'),
  solid('SrCO3', { 'Sr^2+': 1, 'CO3^2-': 1 }, 7e-10, '#f7f8f9', 'white'),
  solid('SrCrO4', { 'Sr^2+': 1, 'CrO4^2-': 1 }, 3.6e-5, '#f4e36b', 'yellow'),
  solid('SrC2O4', { 'Sr^2+': 1, 'C2O4^2-': 1 }, 4e-7, '#f7f8f9', 'white'),
  solid('CaSO4', { 'Ca^2+': 1, 'SO4^2-': 1 }, 6.1e-5, '#f7f8f9', 'white'),
  solid('CaCO3', { 'Ca^2+': 1, 'CO3^2-': 1 }, 8.7e-9, '#f7f8f9', 'white', 'ksp', { heat: -1220 }),
  solid('CaC2O4', { 'Ca^2+': 1, 'C2O4^2-': 1 }, 1.96e-9, '#f7f8f9', 'white'),
  solid('CaSO3', { 'Ca^2+': 1, 'SO3^2-': 1 }, 1.3e-8, '#f7f8f9', 'white', 'ksp3'),
  solid('MgCO3', { 'Mg^2+': 1, 'CO3^2-': 1 }, 1e-5, '#f7f8f9', 'white'),
  solid('CuCO3', { 'Cu^2+': 1, 'CO3^2-': 1 }, 2.5e-10, '#63bfb0', 'blue_green'),
  solid('FeCO3', { 'Fe^2+': 1, 'CO3^2-': 1 }, 2.1e-11, '#8fae8b', 'grey_green'),
  solid('NiCO3', { 'Ni^2+': 1, 'CO3^2-': 1 }, 1.4e-7, '#8ecb98', 'green'),
  solid('CoCO3', { 'Co^2+': 1, 'CO3^2-': 1 }, 1.4e-13, '#d98fb0', 'pink'),
  solid('MnCO3', { 'Mn^2+': 1, 'CO3^2-': 1 }, 8.8e-11, '#efe2d6', 'off_white'),
  solid('ZnCO3', { 'Zn^2+': 1, 'CO3^2-': 1 }, 2e-10, '#f7f8f9', 'white'),
  solid('C6H5COOH', { 'C6H5COO-': 1, 'H+': 1 }, 10 ** -4.202 * (3.44 / 122.12), '#fafbfc', 'white', 'benzoic', { hot: 1.2 }),
  hydroxide('Ca^2+', 2, 1.3e-6, '#f7f8f9', 'white', 'ksp', { heat: -985.2 }),
  hydroxide('Sr^2+', 2, 3.2e-4, '#f7f8f9', 'white'),
  hydroxide('Mg^2+', 2, 8.9e-12, '#f7f8f9', 'white'),
  hydroxide('Al^3+', 3, 2e-32, '#f4f7f9', 'white'),
  hydroxide('Zn^2+', 2, 3e-17, '#f7f8f9', 'white', 'ksp2'),
  hydroxide('Pb^2+', 2, 1.2e-15, '#f7f8f9', 'white'),
  hydroxide('Cu^2+', 2, 2.2e-20, '#67b7ea', 'blue'),
  hydroxide('Ni^2+', 2, 1.6e-16, '#86cf8d', 'green'),
  hydroxide('Co^2+', 2, 2.5e-16, '#dd8fa6', 'pink'),
  hydroxide('Fe^2+', 2, 1.8e-15, '#5f8f6b', 'green', 'ksp', { heat: -569 }),
  hydroxide('Fe^3+', 3, 4e-38, '#a14d1f', 'red_brown', 'ksp', { heat: -823 }),
  hydroxide('Cr^3+', 3, 6.7e-31, '#7f9d8c', 'grey_green'),
  hydroxide('Mn^2+', 2, 2e-13, '#e6d5bd', 'off_white'),
];

/** Solids that only the one-way reactions make or use: metals and products that do not redissolve. */
export interface Inert { colour: string; word: ColourWord; form: 'metal' | 'powder' | 'crystals'; heat?: number }
export const INERT: Readonly<Record<string, Inert>> = {
  Na: { colour: '#dfe4e8', word: 'silver', form: 'metal', heat: 0 },
  K: { colour: '#d6dce2', word: 'silver', form: 'metal', heat: 0 },
  Ca: { colour: '#c7ccd0', word: 'silver', form: 'metal', heat: 0 },
  Mg: { colour: '#d3d9de', word: 'silver', form: 'metal', heat: 0 },
  Al: { colour: '#dbe0e4', word: 'silver', form: 'metal', heat: 0 },
  Zn: { colour: '#aab4bc', word: 'grey', form: 'metal', heat: 0 },
  Fe: { colour: '#80888f', word: 'grey', form: 'metal', heat: 0 },
  Ni: { colour: '#b9bdb6', word: 'silver', form: 'metal', heat: 0 },
  Pb: { colour: '#6d747c', word: 'grey', form: 'metal', heat: 0 },
  Cu: { colour: '#b4602f', word: 'red_brown', form: 'metal', heat: 0 },
  Ag: { colour: '#cfd4d8', word: 'silver', form: 'metal', heat: 0 },
  S: { colour: '#f3eeb4', word: 'pale_yellow', form: 'powder', heat: 0 },
  MnO2: { colour: '#3b2a20', word: 'brown', form: 'powder' },
  CuI: { colour: '#efe9dc', word: 'off_white', form: 'powder' },
  C6H3Br3O: { colour: '#fbfbf6', word: 'white', form: 'powder' },
  C8H8N4O4: { colour: '#f3a02e', word: 'orange', form: 'crystals' },
  C9H10N4O4: { colour: '#f0b02f', word: 'orange', form: 'crystals' },
  CaO: { colour: '#f7f8f9', word: 'white', form: 'powder', heat: -634.9 },
  MgO: { colour: '#f7f8f9', word: 'white', form: 'powder' },
  CuO: { colour: '#22211f', word: 'black', form: 'powder', heat: -157.3 },
  ZnO: { colour: '#f4f4e6', word: 'white', form: 'powder' },
};

export type GasId = 'H2' | 'CO2' | 'SO2' | 'NH3' | 'O2' | 'Cl2' | 'NO2' | 'NO';
export const GASES: Readonly<Record<GasId, { colour: string | null; heat?: number; harmful: boolean }>> = {
  H2: { colour: null, heat: 0, harmful: false },
  CO2: { colour: null, heat: -393.51, harmful: false },
  SO2: { colour: null, heat: -296.83, harmful: true },
  NH3: { colour: null, heat: -45.9, harmful: true },
  O2: { colour: null, heat: 0, harmful: false },
  Cl2: { colour: '#cfe08a', heat: 0, harmful: true },
  NO2: { colour: '#a4541f', harmful: true },
  NO: { colour: null, harmful: true },
};
/** A dissolved gas leaves once it passes this concentration, mol dm-3. */
export const ESCAPE: readonly { gas: GasId; species: string; limit: number; hot: number; source: SourceId }[] = [
  { gas: 'CO2', species: 'H2CO3', limit: 1.45 / 44.01, hot: 0.004, source: 'co2' },
  { gas: 'SO2', species: 'H2SO3', limit: 1, hot: 0.02, source: 'fitted' },
  { gas: 'NH3', species: 'NH3', limit: 20, hot: 0.05, source: 'fitted' },
];

/** Standard electrode potentials, V: a metal reduces the ions below it. */
export const METALS: readonly { metal: string; ion: string; z: number; e0: number }[] = [
  { metal: 'Mg', ion: 'Mg^2+', z: 2, e0: -2.372 },
  { metal: 'Al', ion: 'Al^3+', z: 3, e0: -1.662 },
  { metal: 'Zn', ion: 'Zn^2+', z: 2, e0: -0.7618 },
  { metal: 'Fe', ion: 'Fe^2+', z: 2, e0: -0.447 },
  { metal: 'Ni', ion: 'Ni^2+', z: 2, e0: -0.257 },
  { metal: 'Pb', ion: 'Pb^2+', z: 2, e0: -0.1262 },
  { metal: 'Cu', ion: 'Cu^2+', z: 2, e0: 0.337 },
  { metal: 'Ag', ion: 'Ag+', z: 1, e0: 0.7996 },
];
export const FE3_E0 = 0.771;

export interface OneWay {
  id: string;
  from: Amounts;
  to: Amounts;
  phMax?: number;
  phMin?: number;
  /** Needs at least this temperature, °C. */
  warm?: number;
  /** Least concentration of a species, mol dm-3. */
  least?: Amounts;
  /** A solid that must be there but is not used up. */
  catalyst?: string;
  slow?: boolean;
  source: SourceId;
}
const r = (id: string, from: Amounts, to: Amounts, source: SourceId, more: Partial<OneWay> = {}): OneWay => ({ id, from, to, source, ...more });
/** Reactions that run until something is used up, in the order they win when they compete. */
export const ONE_WAY: readonly OneWay[] = [
  r('mno4_fe', { 'MnO4-': 1, 'Fe^2+': 5, 'H+': 8 }, { 'Mn^2+': 1, 'Fe^3+': 5, H2O: 4 }, 'iron', { phMax: 3 }),
  r('mno4_i', { 'MnO4-': 2, 'I-': 10, 'H+': 16 }, { 'Mn^2+': 2, I2: 5, H2O: 8 }, 'e0', { phMax: 3 }),
  r('mno4_so3', { 'MnO4-': 2, 'SO3^2-': 5, 'H+': 6 }, { 'Mn^2+': 2, 'SO4^2-': 5, H2O: 3 }, 'e0', { phMax: 3.5 }),
  r('mno4_h2o2', { 'MnO4-': 2, H2O2: 5, 'H+': 6 }, { 'Mn^2+': 2, O2: 5, H2O: 8 }, 'e0', { phMax: 4 }),
  r('mno4_c2o4', { 'MnO4-': 2, 'C2O4^2-': 5, 'H+': 16 }, { 'Mn^2+': 2, CO2: 10, H2O: 8 }, 'handbook', { phMax: 3, warm: 55 }),
  r('mno4_no2', { 'MnO4-': 2, 'NO2-': 5, 'H+': 6 }, { 'Mn^2+': 2, 'NO3-': 5, H2O: 3 }, 'e0', { phMax: 4 }),
  r('mno4_hcooh', { 'MnO4-': 2, 'HCOO-': 5, 'H+': 11 }, { 'Mn^2+': 2, CO2: 5, H2O: 8 }, 'handbook', { phMax: 4 }),
  r('mno4_ethanol', { 'MnO4-': 4, C2H5OH: 5, 'H+': 12 }, { 'Mn^2+': 4, CH3COOH: 5, H2O: 11 }, 'handbook', { phMax: 3 }),
  r('mno4_propanol', { 'MnO4-': 2, C3H7OH: 5, 'H+': 6 }, { 'Mn^2+': 2, CH3COCH3: 5, H2O: 8 }, 'handbook', { phMax: 3 }),
  r('mno4_ethanal', { 'MnO4-': 2, CH3CHO: 5, 'H+': 6 }, { 'Mn^2+': 2, CH3COOH: 5, H2O: 3 }, 'handbook', { phMax: 3 }),
  r('mno4_neutral_so3', { 'MnO4-': 2, 'SO3^2-': 3, H2O: 1 }, { MnO2: 2, 'SO4^2-': 3, 'OH-': 2 }, 'e0', { phMin: 6 }),
  r('mno4_hcl', { 'MnO4-': 2, 'Cl-': 10, 'H+': 16 }, { 'Mn^2+': 2, Cl2: 5, H2O: 8 }, 'manganese', { phMax: 0.5, least: { 'Cl-': 3 } }),
  r('cr2o7_fe', { 'Cr2O7^2-': 1, 'Fe^2+': 6, 'H+': 14 }, { 'Cr^3+': 2, 'Fe^3+': 6, H2O: 7 }, 'chromium', { phMax: 3 }),
  r('cr2o7_i', { 'Cr2O7^2-': 1, 'I-': 6, 'H+': 14 }, { 'Cr^3+': 2, I2: 3, H2O: 7 }, 'e0', { phMax: 2.5 }),
  r('cr2o7_so3', { 'Cr2O7^2-': 1, 'SO3^2-': 3, 'H+': 8 }, { 'Cr^3+': 2, 'SO4^2-': 3, H2O: 4 }, 'e0', { phMax: 4 }),
  r('cr2o7_ethanal', { 'Cr2O7^2-': 1, CH3CHO: 3, 'H+': 8 }, { 'Cr^3+': 2, CH3COOH: 3, H2O: 4 }, 'handbook', { phMax: 2, warm: 45, slow: true }),
  r('cr2o7_ethanol', { 'Cr2O7^2-': 2, C2H5OH: 3, 'H+': 16 }, { 'Cr^3+': 4, CH3COOH: 3, H2O: 11 }, 'chromium', { phMax: 2, warm: 45, slow: true }),
  r('cr2o7_propanol', { 'Cr2O7^2-': 1, C3H7OH: 3, 'H+': 8 }, { 'Cr^3+': 2, CH3COCH3: 3, H2O: 7 }, 'handbook', { phMax: 2, warm: 45, slow: true }),
  r('iodate', { 'IO3-': 1, 'I-': 5, 'H+': 6 }, { I2: 3, H2O: 3 }, 'handbook', { phMax: 5 }),
  r('cl2_i', { Cl2: 1, 'I-': 2 }, { 'Cl-': 2, I2: 1 }, 'e0'),
  r('br2_i', { Br2: 1, 'I-': 2 }, { 'Br-': 2, I2: 1 }, 'e0'),
  r('cl2_br', { Cl2: 1, 'Br-': 2 }, { 'Cl-': 2, Br2: 1 }, 'e0'),
  r('i2_s2o3', { I2: 1, 'S2O3^2-': 2 }, { 'I-': 2, 'S4O6^2-': 1 }, 'handbook'),
  r('i2_so3', { I2: 1, 'SO3^2-': 1, H2O: 1 }, { 'I-': 2, 'SO4^2-': 1, 'H+': 2 }, 'e0', { phMax: 9 }),
  r('br2_so3', { Br2: 1, 'SO3^2-': 1, H2O: 1 }, { 'Br-': 2, 'SO4^2-': 1, 'H+': 2 }, 'e0', { phMax: 9 }),
  r('cl2_fe', { Cl2: 1, 'Fe^2+': 2 }, { 'Cl-': 2, 'Fe^3+': 2 }, 'e0', { phMax: 7 }),
  r('br2_fe', { Br2: 1, 'Fe^2+': 2 }, { 'Br-': 2, 'Fe^3+': 2 }, 'e0', { phMax: 7 }),
  r('fe3_i', { 'Fe^3+': 2, 'I-': 2 }, { 'Fe^2+': 2, I2: 1 }, 'e0', { phMax: 7 }),
  r('cu_i', { 'Cu^2+': 2, 'I-': 4 }, { CuI: 2, I2: 1 }, 'copper', { phMax: 7.5 }),
  r('h2o2_i', { H2O2: 1, 'I-': 2, 'H+': 2 }, { I2: 1, H2O: 2 }, 'e0', { phMax: 5 }),
  r('h2o2_fe', { H2O2: 1, 'Fe^2+': 2, 'H+': 2 }, { 'Fe^3+': 2, H2O: 2 }, 'e0', { phMax: 5 }),
  r('no2_i', { 'NO2-': 2, 'I-': 2, 'H+': 4 }, { I2: 1, NO: 2, H2O: 2 }, 'handbook', { phMax: 4 }),
  r('no2_acid', { 'NO2-': 2, 'H+': 2 }, { NO: 1, NO2: 1, H2O: 1 }, 'handbook', { phMax: 3 }),
  r('br2_phenol', { Br2: 3, C6H5OH: 1 }, { C6H3Br3O: 1, 'H+': 3, 'Br-': 3 }, 'handbook'),
  r('dnph_ethanal', { C6H6N4O4: 1, CH3CHO: 1 }, { C8H8N4O4: 1, H2O: 1 }, 'handbook', { phMax: 5 }),
  r('dnph_propanone', { C6H6N4O4: 1, CH3COCH3: 1 }, { C9H10N4O4: 1, H2O: 1 }, 'handbook', { phMax: 5 }),
  r('tollens_ethanal', { 'Ag+': 2, CH3CHO: 1, 'OH-': 3 }, { Ag: 2, 'CH3COO-': 1, H2O: 2 }, 'handbook', { phMin: 9, warm: 45, least: { NH3: 0.02 }, slow: true }),
  r('tollens_methanoate', { 'Ag+': 2, 'HCOO-': 1, 'OH-': 3 }, { Ag: 2, 'CO3^2-': 1, H2O: 2 }, 'handbook', { phMin: 9, warm: 45, least: { NH3: 0.02 }, slow: true }),
  r('h2o2_mno2', { H2O2: 2 }, { H2O: 2, O2: 1 }, 'e0', { catalyst: 'MnO2' }),
  r('s2o3_acid', { 'S2O3^2-': 1, 'H+': 2 }, { S: 1, SO2: 1, H2O: 1 }, 'handbook', { phMax: 3, slow: true }),
  r('na_water', { Na: 2, H2O: 2 }, { 'Na+': 2, 'OH-': 2, H2: 1 }, 'water1'),
  r('k_water', { K: 2, H2O: 2 }, { 'K+': 2, 'OH-': 2, H2: 1 }, 'water1'),
  r('ca_water', { Ca: 1, H2O: 2 }, { 'Ca^2+': 1, 'OH-': 2, H2: 1 }, 'water2'),
];

/** Gases bubbled in that react with what is dissolved. */
export const BUBBLED: readonly OneWay[] = [
  r('ethene_br2', { Br2: 1, C2H4: 1 }, { C2H4Br2: 1 }, 'handbook'),
  r('ethene_mno4', { 'MnO4-': 2, C2H4: 5, 'H+': 6, H2O: 2 }, { 'Mn^2+': 2, C2H6O2: 5 }, 'handbook', { phMax: 3 }),
  r('ethene_mno4_base', { 'MnO4-': 2, C2H4: 3, H2O: 4 }, { MnO2: 2, C2H6O2: 3, 'OH-': 2 }, 'handbook', { phMin: 3 }),
];

/** Dry solids on strong heating. */
export const ROASTS: readonly { from: string; to: Amounts; n: number; at: number }[] = [
  { from: 'CaCO3', n: 1, to: { CaO: 1, CO2: 1 }, at: 900 },
  { from: 'MgCO3', n: 1, to: { MgO: 1, CO2: 1 }, at: 500 },
  { from: 'CuCO3', n: 1, to: { CuO: 1, CO2: 1 }, at: 400 },
  { from: 'ZnCO3', n: 1, to: { ZnO: 1, CO2: 1 }, at: 400 },
];

/** Mixtures that do react, in a way this model does not work out. Said plainly, never guessed. */
export const NOT_MODELLED: readonly { all: readonly string[]; metal?: boolean }[] = [
  ...['Cu', 'Ag', 'Pb', 'Fe', 'Zn', 'Ni', 'Al'].map((m) => ({ all: [m, 'NO3-', 'H+'] })),
  ...['Zn^2+', 'Fe^2+', 'Cu^2+', 'Pb^2+', 'Ni^2+', 'Ag+'].map((i) => ({ all: ['Al', i] })),
  { all: ['Al', 'OH-'] }, { all: ['Zn', 'OH-'] },
  { all: ['Ag+', 'S2O3^2-'] }, { all: ['Fe^3+', 'S2O3^2-'] }, { all: ['Cu^2+', 'S2O3^2-'] },
  { all: ['MnO4-', 'S2O3^2-'] }, { all: ['CrO4^2-', 'S2O3^2-'] }, { all: ['CrO4^2-', 'H2O2'] }, { all: ['Cr^3+', 'H2O2'] },
  { all: ['Cl2', 'S2O3^2-'] }, { all: ['Br2', 'S2O3^2-'] }, { all: ['Cl2', 'NH3'] }, { all: ['Br2', 'NH3'] }, { all: ['I2', 'NH3'] },
  { all: ['Cl2', 'OH-'] }, { all: ['Br2', 'OH-'] }, { all: ['I2', 'OH-'] }, { all: ['Mn^2+', 'MnO4-'] }, { all: ['MnO4-', 'C6H5O-'] },
  { all: ['Fe^3+', 'SO3^2-'] }, { all: ['Fe^3+', 'C2O4^2-'] }, { all: ['Cr^3+', 'C2O4^2-'] }, { all: ['Fe^3+', 'CH3COO-'] },
  { all: ['Cu^2+', 'SCN-'] }, { all: ['Co^2+', 'SCN-'] }, { all: ['Ag+', 'SCN-'] }, { all: ['Ag+', 'C2O4^2-'] }, { all: ['Ag+', 'SO3^2-'] },
  { all: ['Cu^2+', 'C2O4^2-'] }, { all: ['Mg^2+', 'C2O4^2-'] }, { all: ['Pb^2+', 'C2O4^2-'] }, { all: ['Pb^2+', 'SO3^2-'] },
  { all: ['Ag+', 'IO3-'] }, { all: ['Pb^2+', 'IO3-'] }, { all: ['Ba^2+', 'IO3-'] }, { all: ['Ag+', 'Fe^2+'] },
];

export type IndicatorId = 'phenolphthalein' | 'methyl_orange' | 'universal' | 'bromothymol' | 'litmus';
/** The slow fading of phenolphthalein in strong alkali (pH 12 to 13) is left out. Colour against pH; between two points the colours blend, as the eye sees them mix. */
export const INDICATORS: Readonly<Record<IndicatorId, { stops: readonly (readonly [number, string])[]; source: SourceId }>> = {
  phenolphthalein: { stops: [[8.3, '#ffffff'], [10, '#e0369a']], source: 'indicator' },
  methyl_orange: { stops: [[3.1, '#e2362b'], [3.7, '#f0852a'], [4.4, '#f5bb33']], source: 'indicator' },
  universal: { stops: [[3, '#d9352f'], [4, '#ec6a2a'], [5, '#f39a2b'], [6, '#e6cf3a'], [7, '#4fb04b'], [8, '#2a9f93'], [9, '#2f86cf'], [10, '#3560c8'], [11, '#5b3db0'], [14, '#5b2a96']], source: 'indicator' },
  bromothymol: { stops: [[6, '#f2d33c'], [6.8, '#62ad58'], [7.6, '#2f6fd0']], source: 'indicator' },
  litmus: { stops: [[4.5, '#d8475a'], [6.4, '#8a5bb0'], [8.3, '#4466c9']], source: 'indicator' },
};
export const STARCH = { colour: '#1a2350', at: 1.5e-5 } as const;

export type ShelfGroup = 'acid_base' | 'metal_salt' | 'anion_salt' | 'redox' | 'organic' | 'indicator' | 'solid' | 'metal';
export interface Reagent {
  id: string;
  group: ShelfGroup;
  /** Moles of each species given by one mole of the reagent. */
  gives: Amounts;
  /** Solutions: offered concentrations, mol dm-3. Solids: absent. */
  strengths?: readonly number[];
  usual?: number;
  /** Solids and metals: molar mass is worked out from this formula. */
  formula: string;
  /** An inert solid (metal) rather than a salt. */
  inert?: string;
  indicator?: IndicatorId;
  drops?: boolean;
  danger?: readonly ('corrosive' | 'toxic' | 'oxidiser' | 'flammable' | 'harmful')[];
  /** Extra acid some solutions are made up with so they stay clear. */
  acid?: number;
  /** Carried in an immiscible organic solvent: only the solvent is added. */
  solvent?: boolean;
}
const sol = (id: string, group: ShelfGroup, formula: string, gives: Amounts, strengths: readonly number[], usual: number, more: Partial<Reagent> = {}): Reagent => ({ id, group, formula, gives, strengths, usual, ...more });
const STANDARD = [0.01, 0.05, 0.1, 0.5, 1] as const;
const dry = (id: string, formula: string, gives: Amounts, more: Partial<Reagent> = {}): Reagent => ({ id, group: 'solid', formula, gives, ...more });
const metal = (id: string, more: Partial<Reagent> = {}): Reagent => ({ id: `metal_${id.toLowerCase()}`, group: 'metal', formula: id, gives: {}, inert: id, ...more });

export const REAGENTS: readonly Reagent[] = [
  { id: 'water', group: 'acid_base', formula: 'H2O', gives: {}, strengths: [0], usual: 0 },
  sol('hcl', 'acid_base', 'HCl', { 'H+': 1, 'Cl-': 1 }, [0.01, 0.1, 0.5, 1, 2, 10], 1, { danger: ['corrosive'] }),
  sol('h2so4', 'acid_base', 'H2SO4', { 'H+': 2, 'SO4^2-': 1 }, [0.05, 0.1, 0.5, 1, 2], 1, { danger: ['corrosive'] }),
  sol('hno3', 'acid_base', 'HNO3', { 'H+': 1, 'NO3-': 1 }, [0.1, 0.5, 1, 2], 1, { danger: ['corrosive'] }),
  sol('ethanoic', 'acid_base', 'CH3COOH', { CH3COOH: 1 }, [0.1, 0.5, 1, 2], 1),
  sol('naoh', 'acid_base', 'NaOH', { 'Na+': 1, 'OH-': 1 }, [0.01, 0.1, 0.5, 1, 2], 1, { danger: ['corrosive'] }),
  sol('ammonia', 'acid_base', 'NH3', { NH3: 1 }, [0.1, 0.5, 1, 2, 10], 2, { danger: ['harmful'] }),
  sol('limewater', 'acid_base', 'Ca(OH)2', { 'Ca^2+': 1, 'OH-': 2 }, [0.0065], 0.0065),
  sol('copper_sulfate', 'metal_salt', 'CuSO4', { 'Cu^2+': 1, 'SO4^2-': 1 }, STANDARD, 0.1, { danger: ['harmful'] }),
  sol('copper_chloride', 'metal_salt', 'CuCl2', { 'Cu^2+': 1, 'Cl-': 2 }, STANDARD, 0.1, { danger: ['harmful'] }),
  sol('nickel_sulfate', 'metal_salt', 'NiSO4', { 'Ni^2+': 1, 'SO4^2-': 1 }, STANDARD, 0.1, { danger: ['toxic'] }),
  sol('cobalt_chloride', 'metal_salt', 'CoCl2', { 'Co^2+': 1, 'Cl-': 2 }, STANDARD, 0.1, { danger: ['toxic'] }),
  sol('iron2_sulfate', 'metal_salt', 'FeSO4', { 'Fe^2+': 1, 'SO4^2-': 1 }, STANDARD, 0.1),
  sol('iron3_chloride', 'metal_salt', 'FeCl3', { 'Fe^3+': 1, 'Cl-': 3 }, [0.005, 0.01, 0.05, 0.1, 0.5], 0.1, { acid: 0.3, danger: ['harmful'] }),
  sol('chromium_sulfate', 'metal_salt', 'Cr2(SO4)3', { 'Cr^3+': 2, 'SO4^2-': 3 }, [0.01, 0.05, 0.1], 0.05),
  sol('manganese_sulfate', 'metal_salt', 'MnSO4', { 'Mn^2+': 1, 'SO4^2-': 1 }, STANDARD, 0.1),
  sol('zinc_sulfate', 'metal_salt', 'ZnSO4', { 'Zn^2+': 1, 'SO4^2-': 1 }, STANDARD, 0.1),
  sol('zinc_chloride', 'metal_salt', 'ZnCl2', { 'Zn^2+': 1, 'Cl-': 2 }, STANDARD, 0.1, { danger: ['harmful'] }),
  sol('aluminium_chloride', 'metal_salt', 'AlCl3', { 'Al^3+': 1, 'Cl-': 3 }, STANDARD, 0.1),
  sol('lead_nitrate', 'metal_salt', 'Pb(NO3)2', { 'Pb^2+': 1, 'NO3-': 2 }, STANDARD, 0.1, { danger: ['toxic'] }),
  sol('silver_nitrate', 'metal_salt', 'AgNO3', { 'Ag+': 1, 'NO3-': 1 }, [0.01, 0.05, 0.1], 0.1, { danger: ['corrosive'] }),
  sol('magnesium_sulfate', 'metal_salt', 'MgSO4', { 'Mg^2+': 1, 'SO4^2-': 1 }, STANDARD, 0.1),
  sol('magnesium_chloride', 'metal_salt', 'MgCl2', { 'Mg^2+': 1, 'Cl-': 2 }, STANDARD, 0.1),
  sol('calcium_chloride', 'metal_salt', 'CaCl2', { 'Ca^2+': 1, 'Cl-': 2 }, STANDARD, 0.1),
  sol('strontium_chloride', 'metal_salt', 'SrCl2', { 'Sr^2+': 1, 'Cl-': 2 }, STANDARD, 0.1),
  sol('barium_chloride', 'metal_salt', 'BaCl2', { 'Ba^2+': 1, 'Cl-': 2 }, STANDARD, 0.1, { danger: ['toxic'] }),
  sol('sodium_chloride', 'anion_salt', 'NaCl', { 'Na+': 1, 'Cl-': 1 }, STANDARD, 0.1),
  sol('potassium_bromide', 'anion_salt', 'KBr', { 'K+': 1, 'Br-': 1 }, STANDARD, 0.1),
  sol('potassium_iodide', 'anion_salt', 'KI', { 'K+': 1, 'I-': 1 }, STANDARD, 0.1),
  sol('sodium_sulfate', 'anion_salt', 'Na2SO4', { 'Na+': 2, 'SO4^2-': 1 }, STANDARD, 0.1),
  sol('sodium_carbonate', 'anion_salt', 'Na2CO3', { 'Na+': 2, 'CO3^2-': 1 }, STANDARD, 0.5),
  sol('sodium_hydrogencarbonate', 'anion_salt', 'NaHCO3', { 'Na+': 1, 'HCO3-': 1 }, STANDARD, 0.5),
  sol('sodium_nitrate', 'anion_salt', 'NaNO3', { 'Na+': 1, 'NO3-': 1 }, STANDARD, 0.1),
  sol('sodium_nitrite', 'anion_salt', 'NaNO2', { 'Na+': 1, 'NO2-': 1 }, STANDARD, 0.1, { danger: ['toxic'] }),
  sol('sodium_sulfite', 'anion_salt', 'Na2SO3', { 'Na+': 2, 'SO3^2-': 1 }, STANDARD, 0.1),
  sol('sodium_thiosulfate', 'anion_salt', 'Na2S2O3', { 'Na+': 2, 'S2O3^2-': 1 }, STANDARD, 0.1),
  sol('sodium_ethanoate', 'anion_salt', 'CH3COONa', { 'Na+': 1, 'CH3COO-': 1 }, STANDARD, 0.1),
  sol('sodium_ethanedioate', 'anion_salt', 'Na2C2O4', { 'Na+': 2, 'C2O4^2-': 1 }, [0.01, 0.05, 0.1], 0.05, { danger: ['harmful'] }),
  sol('ammonium_chloride', 'anion_salt', 'NH4Cl', { 'NH4+': 1, 'Cl-': 1 }, STANDARD, 0.1),
  sol('potassium_thiocyanate', 'anion_salt', 'KSCN', { 'K+': 1, 'SCN-': 1 }, [0.001, 0.005, 0.01, 0.1], 0.01, { danger: ['harmful'] }),
  sol('potassium_manganate', 'redox', 'KMnO4', { 'K+': 1, 'MnO4-': 1 }, [0.001, 0.005, 0.02], 0.02, { danger: ['oxidiser', 'harmful'] }),
  sol('potassium_dichromate', 'redox', 'K2Cr2O7', { 'K+': 2, 'Cr2O7^2-': 1 }, [0.005, 0.02, 0.05], 0.02, { danger: ['toxic', 'oxidiser'] }),
  sol('potassium_chromate', 'redox', 'K2CrO4', { 'K+': 2, 'CrO4^2-': 1 }, [0.01, 0.05, 0.1], 0.05, { danger: ['toxic'] }),
  sol('potassium_iodate', 'redox', 'KIO3', { 'K+': 1, 'IO3-': 1 }, [0.005, 0.01, 0.02], 0.01, { danger: ['oxidiser'] }),
  sol('hydrogen_peroxide', 'redox', 'H2O2', { H2O2: 1 }, [0.1, 0.5, 1], 0.5, { danger: ['oxidiser'] }),
  sol('chlorine_water', 'redox', 'Cl2', { Cl2: 1 }, [0.05], 0.05, { danger: ['toxic'] }),
  sol('bromine_water', 'redox', 'Br2', { Br2: 1 }, [0.01, 0.05], 0.05, { danger: ['toxic'] }),
  sol('iodine_solution', 'redox', 'I2', { I2: 1, 'K+': 2, 'I-': 2 }, [0.005, 0.01, 0.05], 0.01),
  sol('ethanol', 'organic', 'C2H5OH', { C2H5OH: 1 }, [1, 5], 5, { danger: ['flammable'] }),
  sol('propan2ol', 'organic', 'C3H7OH', { C3H7OH: 1 }, [1, 5], 5, { danger: ['flammable'] }),
  sol('ethanal', 'organic', 'CH3CHO', { CH3CHO: 1 }, [0.1, 1], 1, { danger: ['flammable', 'harmful'] }),
  sol('propanone', 'organic', 'CH3COCH3', { CH3COCH3: 1 }, [0.1, 1], 1, { danger: ['flammable'] }),
  sol('methanoic', 'organic', 'HCOOH', { HCOOH: 1 }, [0.1, 0.5, 1], 0.5, { danger: ['corrosive'] }),
  sol('phenol', 'organic', 'C6H5OH', { C6H5OH: 1 }, [0.05, 0.1], 0.1, { danger: ['toxic', 'corrosive'] }),
  sol('dnph', 'organic', 'C6H6N4O4', { C6H6N4O4: 1, 'H+': 20, 'SO4^2-': 10 }, [0.05], 0.05, { danger: ['harmful'] }),
  sol('chloroform', 'organic', 'CHCl3', {}, [0], 0, { solvent: true, danger: ['harmful'] }),
  ...(['phenolphthalein', 'methyl_orange', 'universal', 'bromothymol', 'litmus'] as const).map(
    (id): Reagent => ({ id, group: 'indicator', formula: '', gives: {}, indicator: id, drops: true }),
  ),
  { id: 'starch', group: 'indicator', formula: '', gives: { starch: 1 }, drops: true },
  dry('calcium_carbonate', 'CaCO3', { 'Ca^2+': 1, 'CO3^2-': 1 }),
  dry('magnesium_carbonate', 'MgCO3', { 'Mg^2+': 1, 'CO3^2-': 1 }),
  dry('copper_carbonate', 'CuCO3', { 'Cu^2+': 1, 'CO3^2-': 1 }, { danger: ['harmful'] }),
  dry('zinc_carbonate', 'ZnCO3', { 'Zn^2+': 1, 'CO3^2-': 1 }),
  dry('sodium_carbonate_solid', 'Na2CO3', { 'Na+': 2, 'CO3^2-': 1 }),
  dry('sodium_chloride_solid', 'NaCl', { 'Na+': 1, 'Cl-': 1 }),
  dry('calcium_hydroxide', 'Ca(OH)2', { 'Ca^2+': 1, 'OH-': 2 }, { danger: ['corrosive'] }),
  dry('benzoic_acid', 'C6H5COOH', { C6H5COOH: 1 }),
  dry('manganese_dioxide', 'MnO2', {}, { inert: 'MnO2', danger: ['harmful'] }),
  metal('Mg', { danger: ['flammable'] }), metal('Al'), metal('Zn'), metal('Fe'), metal('Cu'), metal('Pb', { danger: ['toxic'] }), metal('Ag'),
  metal('Ca', { danger: ['flammable'] }), metal('Na', { danger: ['flammable', 'corrosive'] }), metal('K', { danger: ['flammable', 'corrosive'] }),
];
