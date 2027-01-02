/**
 * Benches for handbook practicals 1–20 (handbook PDF pages 18–76): which instrument carries out
 * each engine step, and how the engine's own observation looks in the vessel. Nothing here
 * decides a result: the observation key and colour come from the engine.
 */
import type { HandbookModel, HandbookResult, HandbookRun } from '../engine/localAdapter';
import {
  COLOURS,
  WATER,
  type Appearance,
  type BenchEffect,
  type BenchKind,
  type BenchSpec,
  type BenchStep,
  type ItemData,
} from './benchModel';

type Item = readonly [id: string, kind: BenchKind, labelKey?: string | undefined, data?: ItemData | undefined];
type Act = readonly [tool: string, effect: BenchEffect, target?: string | undefined, look?: Appearance | undefined, left?: Pick<BenchStep, 'set' | 'seat'> | undefined];
interface Layout {
  items: readonly Item[];
  main: string | null;
  steps: Readonly<Record<string, Act>>;
  start?: BenchSpec['start'];
  outcome?: Appearance | null;
  reagents?: Record<string, string>;
  flame?: string;
  begin?: BenchSpec['begin'];
}
const look = (colour: string, visual: Appearance['visual'] = 'none', second: string | null = null) =>
  ({ colour, visual, second }) satisfies Appearance;

const TUBE_BENCH: readonly Item[] = [
  ['test_tube', 'test_tube'],
  ['reagent_bottle', 'reagent_bottle'],
  ['dropper', 'dropper'],
  ['glass_rod', 'glass_rod'],
];
const TITRATION: readonly Item[] = [
  ['burette', 'burette'],
  ['retort_stand', 'retort_stand'],
  ['conical_flask', 'conical_flask'],
  ['pipette', 'pipette'],
  ['funnel', 'funnel'],
];
const METAL: Readonly<Record<string, string>> = { Na: '#c9ced2', Mg: '#dfe4e7', Ca: '#b9bfc2' };
const PERMANGANATE = COLOURS.purple;
const IODINE = '#8a3f12';

/** How an engine observation looks; anything not listed is a plain solution of its colour. */
function appearance(result: HandbookResult, detector: string): Appearance {
  const key = result.observation.replace('labs.observation.', '');
  const c = result.colour;
  switch (key) {
    case 'sulfate':
    case 'sulfide':
      return look(WATER, 'precipitate', key === 'sulfate' ? COLOURS.white : c);
    case 'silver_bromide':
    case 'silver_iodide':
    case 'solubility_IS':
      return look(WATER, 'precipitate', c);
    case 'solubility_SS':
    case 'thiosulfate':
    case 'carbonate_carbon_dioxide':
      return look(COLOURS.white, 'cloudy');
    case 'sulfite':
    case 'carbonate':
    case 'metal_hydrogen':
    case 'sodium_water':
    case 'magnesium_hot':
    case 'hydrogen_collected':
    case 'oxygen_collected':
    case 'nitrate_oxygen':
      return look(WATER, 'bubbles');
    case 'nitrate':
      return look(COLOURS.pale_green, 'ring', c);
    case 'nitrite':
    case 'nitrate_nitrogen_dioxide':
      return look(WATER, 'coloured_gas', COLOURS.brown);
    case 'ammonia_fumes':
      return look(WATER, 'coloured_gas', '#ffffff');
    // The organic (chloroform) layer is the denser, lower one.
    case 'bromine_layer':
    case 'iodine_layer':
      return look(c, 'two_layers', WATER);
    case 'litmus_blue':
    case 'ammonium_acidic':
      return look(WATER);
    case 'nessler_brown':
      return look(detector === 'Nessler' ? c : WATER);
    default:
      return look(c);
  }
}

function layoutFor(run: HandbookRun, result: HandbookResult | null): Layout {
  const pick = (id: string) => String(run.inputs[id] ?? '');
  const outcome = result ? appearance(result, pick('detector')) : null;
  switch (run.number) {
    case 1:
      return {
        items: [
          ['cathode_tube', 'cathode_tube', undefined, { tube: pick('tube'), polarity: pick('polarity') }],
          ['induction_coil', 'induction_coil'],
          ['switch', 'switch'],
          ['power_supply', 'power_supply'],
        ],
        main: 'cathode_tube',
        steps: {
          connect: ['induction_coil', 'prepare', 'cathode_tube'],
          energize: ['switch', 'switch_on', 'cathode_tube'],
          observe: ['cathode_tube', 'observe'],
          switch_off: ['switch', 'switch_off', 'cathode_tube'],
        },
      };
    case 2:
      return {
        items: [
          [
            'molecular_kit',
            'molecular_kit',
            undefined,
            {
              formula: pick('molecule'),
              shape: run.step >= 2 ? (result?.shape ?? null) : null,
              bonds: run.step >= 2 ? (result?.bonds ?? 0) : 0,
              lonePairs: run.step >= 2 ? (result?.lonePairs ?? 0) : 0,
            },
          ],
        ],
        main: 'molecular_kit',
        steps: {
          choose_centre: ['molecular_kit', 'prepare'],
          assemble: ['molecular_kit', 'prepare'],
          inspect: ['molecular_kit', 'observe'],
        },
      };
    case 3: {
      const glass = pick('glassware') as BenchKind;
      const difference =
        result?.readings.find((r) => r.label === 'labs.reading.difference')?.value ?? 0;
      return {
        items: [
          [
            'beam_balance',
            'beam_balance',
            'ui.practice.instrument.balance',
            {
              tilt: run.step >= 3 ? Math.sign(difference) : 0,
              display: run.step >= 3 ? `${run.inputs.sliders} g` : '',
              bonds: run.step >= 3 ? 1 : 0,
            },
          ],
          ['glassware', glass],
          ['weights', 'weights'],
          ['weighing_boat', 'weighing_boat'],
        ],
        main: 'beam_balance',
        steps: {
          inspect_glassware: ['glassware', 'observe'],
          zero_balance: ['beam_balance', 'prepare'],
          load_pan: ['weights', 'prepare', 'beam_balance'],
          read_balance: ['beam_balance', 'observe'],
        },
      };
    }
    case 4: {
      // Where the liquid stands in the drawing: about a third, just below the mark, at the mark.
      const [some, near, mark] = [0.3, 0.79, 0.83];
      const eye = pick('eye');
      const level = mark + (eye === 'eye_above' ? 0.03 : eye === 'eye_below' ? -0.02 : 0);
      const shown = (id: string) =>
        `${(result?.readings.find((r) => r.label === `labs.reading.${id}`)?.value ?? 0).toFixed(2)} g`;
      const rinsed = pick('rinse') !== 'rinse_none';
      const flask = pick('flask');
      return {
        items: [
          [
            'volumetric_flask',
            'volumetric_flask',
            flask ? `exp04.apparatus.volumetric_flask_${flask}` : undefined,
            run.step >= 11 ? { tag: [pick('label_name').replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]!), `${pick('label_concentration')} mol dm⁻³`] } : {},
          ],
          [
            'beam_balance',
            'beam_balance',
            'ui.practice.instrument.balance',
            { display: run.step === 1 ? shown('watch_glass') : run.step === 2 || run.step === 3 ? shown('balance_total') : '' },
          ],
          ['watch_glass', 'watch_glass'],
          ['reagent_bottle', 'reagent_bottle', 'practical.instrument.sodium_carbonate'],
          ['spatula', 'spatula'],
          ['funnel', 'funnel'],
          ['wash_bottle', 'wash_bottle'],
          ['dropper', 'dropper'],
          ['beaker', 'beaker', 'practical.instrument.water_beaker'],
          ['stopper', 'stopper', 'practical.instrument.glass_stopper'],
        ],
        main: 'volumetric_flask',
        reagents: { reagent_bottle: COLOURS.white },
        begin: { beaker: { level: 0.6 }, wash_bottle: { level: 0.6 }, watch_glass: { solid: null } },
        steps: {
          weigh_watch_glass: ['beam_balance', 'weigh', 'watch_glass', undefined, { seat: { watch_glass: 'beam_balance' } }],
          weigh_solid: ['spatula', 'add', 'watch_glass', undefined, { set: { watch_glass: { solid: COLOURS.white, level: 0 } } }],
          place_funnel: ['funnel', 'prepare', 'volumetric_flask', undefined, { seat: { funnel: 'volumetric_flask' } }],
          transfer_solid: ['watch_glass', 'pour', 'funnel', undefined, {
            seat: { watch_glass: null },
            set: { watch_glass: { solid: null, level: 0 }, funnel: { level: 0 }, volumetric_flask: { solid: COLOURS.white } },
          }],
          rinse_glassware: rinsed
            ? ['wash_bottle', 'pour', 'funnel', undefined, { seat: { funnel: null }, set: { funnel: { level: 0 }, volumetric_flask: { level: 0.07 } } }]
            : ['wash_bottle', 'prepare', undefined, undefined, { seat: { funnel: null } }],
          add_some_water: ['wash_bottle', 'pour', 'volumetric_flask', undefined, { set: { volumetric_flask: { level: some } } }],
          swirl_dissolve: ['volumetric_flask', 'mix', undefined, undefined, { set: { volumetric_flask: { level: some, solid: null } } }],
          fill_near_mark: ['wash_bottle', 'pour', 'volumetric_flask', undefined, { set: { volumetric_flask: { level: near } } }],
          adjust_to_mark: ['dropper', 'add', 'volumetric_flask', undefined, { set: { volumetric_flask: { level } } }],
          mix_solution: ['volumetric_flask', 'mix', undefined, undefined, { seat: { stopper: 'volumetric_flask' }, set: { volumetric_flask: { level } } }],
          label_flask: ['volumetric_flask', 'prepare'],
        },
      };
    }
    case 5:
      return {
        items: [
          ['boiling_tube', 'boiling_tube'],
          ['retort_stand', 'retort_stand'],
          ['burner', 'burner'],
          ['delivery_tube', 'delivery_tube'],
          ['gas_collector', 'gas_collector'],
          ['water_bath', 'water_bath'],
          ['top_balance', 'balance', 'ui.practice.instrument.top_balance'],
          ['thermometer', 'thermometer'],
          ['barometer', 'barometer'],
          ['measuring_cylinder', 'measuring_cylinder'],
        ],
        main: 'boiling_tube',
        start: { colour: COLOURS.grey, form: 'solid' },
        steps: {
          assemble: ['delivery_tube', 'prepare', 'gas_collector'],
          weigh_before: ['top_balance', 'weigh', 'boiling_tube'],
          heat: ['burner', 'heat', 'boiling_tube'],
          cool: ['burner', 'cool'],
          equalize: ['gas_collector', 'observe'],
          read_gas: ['barometer', 'measure'],
        },
      };
    case 6:
      return {
        items: [
          ['gas_collector', 'gas_collector'],
          ['beaker', 'beaker'],
          ['retort_stand', 'retort_stand'],
          ['measuring_cylinder', 'measuring_cylinder'],
          ['thermometer', 'thermometer'],
          ['barometer', 'barometer'],
          ['stopper', 'stopper', 'ui.practice.instrument.stopper_wire'],
        ],
        main: 'gas_collector',
        steps: {
          assemble: ['retort_stand', 'prepare', 'gas_collector'],
          add_acid: ['measuring_cylinder', 'pour', 'beaker'],
          invert: ['gas_collector', 'prepare'],
          react: ['gas_collector', 'observe', undefined, look(WATER, 'bubbles')],
          equalize: ['gas_collector', 'observe'],
          read_gas: ['barometer', 'measure'],
        },
      };
    case 7:
      return {
        items: [
          ['calorimeter', 'calorimeter'],
          ['thermometer', 'thermometer'],
          ['glass_rod', 'glass_rod'],
          ['beaker', 'beaker'],
          ['reagent_bottle', 'reagent_bottle'],
        ],
        main: 'calorimeter',
        start: { colour: WATER, form: 'solution' },
        steps: {
          insulate: ['calorimeter', 'prepare'],
          measure_initial: ['thermometer', 'measure', 'beaker'],
          mix: ['beaker', 'pour', 'calorimeter'],
          stir: ['glass_rod', 'mix', 'calorimeter'],
          read_maximum: ['thermometer', 'measure', 'calorimeter'],
        },
      };
    case 8:
      return {
        items: [
          ['calorimeter', 'calorimeter'],
          ['watch_glass', 'watch_glass'],
          ['beaker', 'beaker'],
          ['thermometer', 'thermometer'],
          ['glass_rod', 'glass_rod'],
          ['top_balance', 'balance', 'ui.practice.instrument.top_balance'],
          ['measuring_cylinder', 'measuring_cylinder'],
        ],
        main: 'calorimeter',
        start: { colour: WATER, form: 'solution' },
        reagents: { watch_glass: COLOURS.white },
        steps: {
          insulate: ['calorimeter', 'prepare'],
          path_a: ['watch_glass', 'add', 'calorimeter'],
          path_b: ['beaker', 'pour', 'calorimeter'],
          rinse: ['calorimeter', 'prepare'],
          path_c: ['beaker', 'pour', 'calorimeter'],
          path_d: ['watch_glass', 'add', 'calorimeter'],
          compare_paths: ['thermometer', 'measure', 'calorimeter'],
        },
      };
    case 9: {
      const air = pick('medium') === 'air';
      const metal = METAL[pick('metal')] ?? COLOURS.grey;
      return {
        items: [
          ['test_tube', 'test_tube'],
          ['watch_glass', 'watch_glass'],
          ['beaker', 'beaker'],
          ['glass_rod', 'glass_rod'],
          ['dropper', 'dropper'],
          ['tube_holder', 'tube_holder'],
          ['burner', 'burner'],
          ['trough', 'trough'],
        ],
        main: 'test_tube',
        start: { colour: metal, form: 'metal' },
        reagents: { watch_glass: metal },
        outcome: air ? look(WATER, 'metal_coating', '#8d9499') : outcome,
        steps: {
          prepare_sample: ['watch_glass', 'prepare', 'test_tube'],
          expose: air ? ['test_tube', 'observe'] : ['beaker', 'pour', 'test_tube', outcome ?? look(WATER)],
          observe: ['test_tube', 'observe'],
        },
      };
    }
    case 10:
      return {
        items: [
          ['burner', 'burner'],
          ['wire_loop', 'wire_loop'],
          ['reagent_bottle', 'reagent_bottle'],
          ['watch_glass', 'watch_glass'],
          ['cobalt_glass', 'cobalt_glass'],
          ['dropper', 'dropper'],
          ['glass_rod', 'glass_rod'],
        ],
        main: null,
        reagents: { watch_glass: COLOURS.white },
        ...(result ? { flame: result.colour } : {}),
        steps: {
          clean_wire: ['wire_loop', 'prepare', 'reagent_bottle'],
          wet_wire: ['wire_loop', 'add', 'watch_glass'],
          blue_flame: ['burner', 'heat', 'wire_loop'],
          observe: ['cobalt_glass', 'observe', 'burner'],
        },
      };
    case 11:
      return {
        items: [
          ...TUBE_BENCH,
          ['tube_holder', 'tube_holder'],
          ['water_bath', 'water_bath'],
          ['burner', 'burner'],
          ...(pick('anion') === 'SO3^2-'
            ? ([['test_strip', 'test_strip', undefined, { strip: run.step >= 4 ? COLOURS.green : COLOURS.orange }]] as const)
            : []),
        ],
        main: 'test_tube',
        outcome,
        steps: {
          prepare_sample: ['reagent_bottle', 'pour', 'test_tube'],
          add_reagent: ['dropper', 'add', 'test_tube'],
          confirm: ['dropper', 'add', 'test_tube', outcome ?? look(WATER)],
          observe: ['test_tube', 'observe'],
        },
      };
    case 12: {
      const nessler = pick('detector') === 'Nessler';
      return {
        items: [
          ['crucible', 'crucible'],
          ['clay_triangle', 'clay_triangle'],
          ['tripod', 'tripod'],
          ['burner', 'burner'],
          ['beaker', 'beaker'],
          ['tongs', 'tongs'],
          ['glass_rod', 'glass_rod'],
          nessler
            ? ['dropper', 'dropper']
            : ['test_strip', 'test_strip', undefined, { strip: run.step >= 6 ? COLOURS.blue : COLOURS.red }],
        ],
        main: 'crucible',
        start: { colour: METAL.Mg!, form: 'metal' },
        reagents: { dropper: COLOURS.pale_yellow },
        outcome: nessler && result ? look(result.colour) : look(COLOURS.white, 'cloudy'),
        steps: {
          clean_magnesium: ['crucible', 'observe'],
          close_lid: ['crucible', 'prepare'],
          heat: ['burner', 'heat', 'crucible'],
          cool: ['burner', 'cool'],
          add_water: ['beaker', 'pour', 'crucible', look(COLOURS.white, 'cloudy')],
          test_gas: nessler ? ['dropper', 'add', 'crucible'] : ['test_strip', 'observe', 'crucible'],
        },
      };
    }
    case 13: {
      const silver = pick('halide_test').startsWith('AgNO3');
      const halide = pick('halide');
      const solid =
        halide === 'Cl-' ? COLOURS.white : halide === 'Br-' ? '#e8dfb3' : '#ead24c';
      return {
        items: TUBE_BENCH,
        main: 'test_tube',
        outcome,
        steps: {
          prepare_sample: ['reagent_bottle', 'pour', 'test_tube'],
          add_reagent: ['dropper', 'add', 'test_tube', silver ? look(WATER, 'precipitate', solid) : look(WATER)],
          confirm: ['dropper', 'add', 'test_tube', outcome ?? look(WATER)],
          observe: ['test_tube', 'observe'],
        },
      };
    }
    case 14:
      return {
        items: [
          ...TITRATION,
          ['white_tile', 'white_tile'],
          ['reagent_bottle', 'reagent_bottle'],
          ['dropper', 'dropper'],
          ['glass_rod', 'glass_rod'],
        ],
        main: 'conical_flask',
        outcome,
        steps: {
          rinse_pipette: ['pipette', 'prepare'],
          transfer_iodate: ['pipette', 'pour', 'conical_flask', look(WATER)],
          acid_and_iodide: ['reagent_bottle', 'pour', 'conical_flask', look(IODINE)],
          rinse_burette: ['funnel', 'pour', 'burette'],
          titrate_pale: ['burette', 'titrate', 'conical_flask', look(COLOURS.pale_yellow)],
          add_starch: ['dropper', 'add', 'conical_flask', look(COLOURS.deep_blue)],
          titrate_endpoint: ['burette', 'titrate', 'conical_flask', look(WATER)],
        },
      };
    case 15: {
      const detector = pick('detector');
      const blue = result?.observation === 'labs.observation.litmus_blue';
      return {
        items: [
          ['test_tube', 'test_tube'],
          ['reagent_bottle', 'reagent_bottle'],
          ['water_bath', 'water_bath'],
          ['spatula', 'spatula'],
          detector === 'HCl_rod'
            ? ['detector', 'glass_rod']
            : detector === 'Nessler'
              ? ['detector', 'dropper']
              : ['detector', 'test_strip', undefined, { strip: run.step >= 3 && blue ? COLOURS.blue : COLOURS.red }],
        ],
        main: 'test_tube',
        outcome,
        reagents: { detector: COLOURS.pale_yellow },
        steps: {
          prepare_sample: ['reagent_bottle', 'pour', 'test_tube'],
          warm_if_needed: ['water_bath', 'heat', 'test_tube'],
          test_gas: [
            'detector',
            detector === 'Nessler' ? 'add' : 'observe',
            'test_tube',
            ...(outcome ? ([outcome] as const) : ([] as const)),
          ],
          observe: ['test_tube', 'observe'],
        },
      };
    }
    case 16:
      return {
        items: [...TUBE_BENCH, ['beaker', 'beaker']],
        main: 'test_tube',
        outcome,
        reagents: { dropper: pick('anion_salt') === 'CrO4^2-' ? COLOURS.yellow : WATER },
        steps: {
          prepare_sample: ['reagent_bottle', 'pour', 'test_tube'],
          add_dropwise: ['dropper', 'add', 'test_tube', outcome ?? look(WATER)],
          swirl: ['glass_rod', 'mix', 'test_tube'],
          observe: ['test_tube', 'observe'],
        },
      };
    case 17:
      return {
        items: [
          ['boiling_tube', 'boiling_tube'],
          ['retort_stand', 'retort_stand'],
          ['burner', 'burner'],
          ['delivery_tube', 'delivery_tube'],
          ['test_tube', 'test_tube'],
          ['tube_holder', 'tube_holder'],
          ['test_strip', 'test_strip'],
          ['glass_rod', 'glass_rod'],
        ],
        main: 'test_tube',
        start: { colour: WATER, form: 'solution' },
        outcome,
        steps: {
          prepare_sample: ['boiling_tube', 'prepare'],
          connect_delivery: ['delivery_tube', 'prepare', 'test_tube'],
          heat: ['burner', 'heat', 'boiling_tube'],
          test_gas: ['test_tube', 'observe', undefined, outcome ?? look(WATER)],
          disconnect_delivery: ['delivery_tube', 'prepare', 'test_tube'],
          remove_heat: ['burner', 'prepare'],
        },
      };
    case 18:
      return {
        // The handbook dissolves each salt in its own test tube (PDF page 71).
        items: [
          ['test_tube', 'test_tube'],
          ['top_balance', 'balance', 'ui.practice.instrument.top_balance'],
          ['measuring_cylinder', 'measuring_cylinder'],
          ['glass_rod', 'glass_rod'],
          ['spatula', 'spatula'],
        ],
        main: 'test_tube',
        start: { colour: result?.colour ?? COLOURS.white, form: 'solid' },
        outcome,
        steps: {
          weigh_salt: ['top_balance', 'weigh', 'test_tube'],
          add_distilled_water: ['measuring_cylinder', 'pour', 'test_tube', outcome ?? look(WATER)],
          stir: ['glass_rod', 'mix', 'test_tube'],
          observe: ['test_tube', 'observe'],
        },
      };
    case 19:
      return {
        items: [
          ...TITRATION,
          ['white_tile', 'white_tile'],
          ['volumetric_flask', 'volumetric_flask'],
          ['measuring_cylinder', 'measuring_cylinder'],
          ['stopwatch', 'stopwatch'],
        ],
        main: 'conical_flask',
        outcome,
        reagents: { burette: PERMANGANATE, volumetric_flask: '#e3f0dd' },
        steps: {
          prepare_ferrous: ['volumetric_flask', 'mix'],
          pipette_sample: ['pipette', 'pour', 'conical_flask', look('#e3f0dd')],
          add_acids: ['measuring_cylinder', 'pour', 'conical_flask'],
          rinse_burette: ['funnel', 'pour', 'burette'],
          titrate_endpoint: ['burette', 'titrate', 'conical_flask', look(COLOURS.pale_pink)],
          wait_30_seconds: ['stopwatch', 'measure'],
        },
      };
    default:
      return {
        items: [
          ...TITRATION,
          ['white_tile', 'white_tile'],
          ['watch_glass', 'watch_glass'],
          ['volumetric_flask', 'volumetric_flask'],
          ['measuring_cylinder', 'measuring_cylinder'],
          ['burner', 'burner'],
          ['stopwatch', 'stopwatch'],
        ],
        main: 'conical_flask',
        outcome,
        reagents: { burette: PERMANGANATE, watch_glass: COLOURS.white },
        steps: {
          prepare_oxalate: ['volumetric_flask', 'mix'],
          pipette_sample: ['pipette', 'pour', 'conical_flask', look(WATER)],
          add_acid: ['measuring_cylinder', 'pour', 'conical_flask'],
          warm: ['burner', 'heat', 'conical_flask'],
          rinse_burette: ['funnel', 'pour', 'burette'],
          titrate_endpoint: ['burette', 'titrate', 'conical_flask', look(COLOURS.pale_pink)],
          wait_30_seconds: ['stopwatch', 'measure'],
        },
      };
  }
}

export function handbookBench(
  model: HandbookModel,
  run: HandbookRun,
  result: HandbookResult | null,
  label: (key: string) => string,
): BenchSpec {
  const layout = layoutFor(run, result);
  return {
    items: layout.items.map(([id, kind, key, data]) => ({
      id,
      kind,
      label: label(key ?? `ui.practice.instrument.${kind}`),
      ...(data ? { data } : {}),
    })),
    steps: model.steps.map((id) => {
      const [tool, effect, target, appearanceOf, left] = layout.steps[id]!;
      return { id, toolId: tool, effect, targetId: target ?? null, appearance: appearanceOf ?? null, ...left };
    }),
    mainId: layout.main,
    start: layout.start ?? null,
    outcome: layout.outcome ?? null,
    ...(layout.reagents ? { reagents: layout.reagents } : {}),
    ...(layout.begin ? { begin: layout.begin } : {}),
    flameColour: layout.flame ?? null,
  };
}
