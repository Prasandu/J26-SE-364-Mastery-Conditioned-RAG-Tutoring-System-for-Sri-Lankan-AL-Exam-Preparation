/**
 * Free practice: the student chooses what goes in, how much, how strong, in which order and how
 * hot. The engine works out what follows; this screen only shows it, in the picture and in words.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/ui/Icon';
import { openBench, type GasTest, type HeatLevel, type Reagent, type ShelfGroup, type VesselAction, type VesselKind, type VesselOutcome } from '../engine/localAdapter';
import type { ExploreState } from '../store/practiceJourney';
import type { BenchScene } from './benchModel';
import { BenchStage } from './BenchStage';
import { closeUp, MAIN, openDuration, openExtent, openFrame, standing, type Move, type Standing } from './openScene';
import type { OpenPreset } from './openPresets';
import { sightText } from './openText';

const GROUPS: readonly ShelfGroup[] = ['acid_base', 'metal_salt', 'anion_salt', 'redox', 'organic', 'indicator', 'solid', 'metal'];
const KINDS: readonly VesselKind[] = ['test_tube', 'boiling_tube', 'conical_flask', 'beaker'];
const HEATS: readonly HeatLevel[] = ['ice', 'room', 'warm', 'boil', 'roast'];
const MOST_VESSELS = 3;
const MOST_ACTIONS = 60;

const unitOf = (r: Reagent) => (r.drops ? 'drops' : r.strengths ? 'cm3' : 'g');
const amountsFor = (r: Reagent, kind: VesselKind): readonly number[] => {
  if (r.drops) return [1, 3, 5];
  if (!r.strengths) return ['Na', 'K'].includes(r.inert ?? '') ? [0.02, 0.05] : [0.05, 0.1, 0.5, 1];
  return kind === 'beaker' || kind === 'conical_flask' ? [0.1, 1, 5, 10, 25, 50] : [0.1, 0.5, 1, 2, 5, 10];
};
const usualAmount = (r: Reagent, kind: VesselKind) => (r.drops ? 3 : !r.strengths ? (r.inert === 'K' || r.inert === 'Na' ? 0.05 : 0.1) : kind === 'beaker' || kind === 'conical_flask' ? 25 : 2);

interface Book {
  state: ExploreState;
  outcomes: VesselOutcome[];
}
const open = (state: ExploreState): Book => ({ state, outcomes: state.vessels.map((v) => openBench.replay(v.kind, v.actions)) });
const fresh = (kind: VesselKind): ExploreState => ({ vessels: [{ kind, actions: [] }], active: 0 });

const still = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Litmus paper after a test; other tests are told in words. */
const STRIP: Readonly<Record<string, string>> = { 'red_litmus:blue': '#4466c9', 'blue_litmus:red': '#d8475a', 'blue_litmus:bleached': '#f6f6f2', 'blue_litmus:nothing': '#4466c9', 'red_litmus:nothing': '#d8475a' };

function moveFor(action: VesselAction, before: VesselOutcome, after: VesselOutcome): Move {
  const base = { action, looks: after.looks, from: before.looks.at(-1)! };
  if (action.type === 'add') {
    const reagent = openBench.reagent(action.reagent)!;
    const alone = openBench.act(openBench.empty('beaker'), { ...action, amount: reagent.drops ? action.amount : Math.min(action.amount, 20) }).looks.at(-1)!;
    const form = !reagent.strengths && !reagent.drops ? (reagent.group === 'metal' ? 'metal' : 'solid') : reagent.drops || action.amount < 1 ? 'drops' : 'liquid';
    return { ...base, form, colour: alone.metal?.colour ?? alone.bed?.colour ?? alone.organic ?? alone.colour };
  }
  const test = after.sights.find((s) => s.kind === 'test');
  const strip = test && STRIP[`${test.test}:${test.result}`];
  return { ...base, form: 'liquid', colour: '#d4ecf7', ...(strip ? { strip } : {}) };
}

export function OpenBench({ preset, saved, onSave }: { preset: OpenPreset; saved: ExploreState | null; onSave: (state: ExploreState) => void }) {
  const { t, i18n } = useTranslation();
  const ids = { search: useId(), amount: useId(), strength: useId() };
  const number = useMemo(() => new Intl.NumberFormat(i18n.language === 'si' ? 'si-LK' : 'en-GB', { maximumSignificantDigits: 3 }), [i18n.language]);
  const [book, setBook] = useState<Book>(() => open(saved ?? fresh(preset.vessel)));
  const [playing, setPlaying] = useState<{ move: Move; before: BenchScene; progress: number } | null>(null);
  const [last, setLast] = useState<Move | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(preset.reagents.length === 0);
  const [chosen, setChosen] = useState(preset.reagents[0] ?? 'copper_sulfate');
  const { vessels, active } = book.state;
  const vessel = vessels[active]!;
  const outcome = book.outcomes[active]!;
  const reagent = openBench.reagent(chosen)!;
  const [strength, setStrength] = useState<number | null>(null);
  const [amount, setAmount] = useState<string>('');
  const dose = amount === '' ? usualAmount(reagent, vessel.kind) : Number(amount);
  const strong = strength !== null && reagent.strengths?.includes(strength) ? strength : reagent.usual;
  const choose = (id: string) => {
    setChosen(id);
    setStrength(null);
    setAmount('');
    setError(null);
  };
  const nameOf = (r: Reagent) => t(`open.reagent.${r.id}`);

  const keep = (next: Book) => {
    setBook(next);
    onSave(next.state);
  };
  const views = (b: Book): Standing[] => b.state.vessels.map((v, i) => ({ kind: v.kind, look: b.outcomes[i]!.looks.at(-1)!, label: t('open.vessel_named', { kind: t(`open.kind.${v.kind}`), number: i + 1 }) }));
  const toolName = (m: Move | null) => (!m ? '' : m.action.type === 'add' ? nameOf(openBench.reagent(m.action.reagent)!) : m.action.type === 'heat' ? t(`open.heat.${m.action.to}`) : m.action.type === 'bubble' ? t(`open.bubble.${m.action.gas}`) : m.action.type === 'test' ? t(`open.test.${m.action.test}`) : t('open.filter'));
  const label = toolName(last);
  const scene = standing(views(book), active, last, label);

  const perform = (action: VesselAction) => {
    if (vessel.actions.length >= MOST_ACTIONS) return setError('reactions.error.long');
    const next = openBench.act(outcome.state, action);
    if (next.error) return setError(next.error);
    setError(null);
    const move = moveFor(action, outcome, next);
    const before = standing(views(book), active, move, toolName(move));
    setLast(move);
    setPlaying(still() ? null : { move, before, progress: 0 });
    keep({
      state: { active, vessels: vessels.map((v, i) => (i === active ? { ...v, actions: [...v.actions, action] } : v)) },
      outcomes: book.outcomes.map((o, i) => (i === active ? next : o)),
    });
  };
  const settle = (state: ExploreState) => {
    setError(null);
    setLast(null);
    setPlaying(null);
    keep(open(state));
  };
  const withActions = (actions: VesselAction[], kind = vessel.kind): ExploreState => ({ active, vessels: vessels.map((v, i) => (i === active ? { kind, actions } : v)) });

  const moving = playing !== null;
  const length = playing ? openDuration(playing.move) : 0;
  useEffect(() => {
    if (!moving) return;
    let handle = 0;
    let begun: number | null = null;
    const tick = (now: number) => {
      begun ??= now;
      const progress = (now - begun) / length;
      setPlaying((p) => (p && progress < 1 ? { ...p, progress } : null));
      if (progress < 1) handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [moving, length, last]);

  const frame = playing ? openFrame(playing.before, scene, playing.move, playing.progress) : { scene, effects: [] };
  const extent = useMemo(() => openExtent(standing(vessels.map((v, i) => ({ kind: v.kind, look: book.outcomes[i]!.looks.at(-1)!, label: '' })), active, null, '')), [vessels, active, book.outcomes]);

  const needle = query.trim().toLocaleLowerCase();
  const shelf = openBench.shelf.filter((r) => {
    if (needle) return `${nameOf(r)} ${r.formula}`.toLocaleLowerCase().includes(needle);
    return all || preset.reagents.includes(r.id);
  });
  const dry = outcome.state.volume <= 0;
  const empty = vessel.actions.length === 0;
  const solids = openBench.solids(outcome.state);
  const say = (action: VesselAction) => {
    if (action.type !== 'add') return action.type === 'heat' ? t(`open.heat.${action.to}`) : action.type === 'bubble' ? t(`open.bubble.${action.gas}`) : action.type === 'test' ? t(`open.test.${action.test}`) : t('open.filter');
    const r = openBench.reagent(action.reagent)!;
    const much = t(`open.amount_${unitOf(r)}`, { amount: number.format(action.amount) });
    return `${much} ${nameOf(r)}${action.strength ? ` (${number.format(action.strength)} mol dm⁻³)` : ''}`;
  };

  return (
    <div className="open-bench">
      <div>
        <BenchStage
          start="3d"
          frame={frame}
          rest={scene}
          extent={extent}
          hint={null}
          selected={null}
          label={t('practical.bench')}
          near={closeUp(views(book)[active]!)}
          onPick={(id) => {
            const to = Number(id.split('-')[1]);
            if (id !== MAIN && Number.isInteger(to) && !moving) {
              setLast(null);
              keep({ ...book, state: { ...book.state, active: to } });
            }
          }}
        >
          <dl className="open-bench__readings">
            <div>
              <dt>{t('open.temperature')}</dt>
              <dd>{number.format(Math.round(outcome.state.temperature * 10) / 10)} °C</dd>
            </div>
            <div>
              <dt>pH</dt>
              <dd>{outcome.ph === null ? '–' : (Math.round(outcome.ph * 10) / 10).toFixed(1)}</dd>
            </div>
            <div>
              <dt>{t('open.volume')}</dt>
              <dd>{number.format(outcome.state.volume + outcome.state.organic)} cm³</dd>
            </div>
          </dl>
        </BenchStage>

        <section className="practical-dock open-bench__conditions" aria-label={t('open.conditions')}>
          <fieldset disabled={moving}>
            <legend>{t('open.heat')}</legend>
            {HEATS.map((to) => (
              <button key={to} type="button" disabled={to === 'roast' ? !dry || empty : dry} onClick={() => perform({ type: 'heat', to })}>
                {t(`open.heat.${to}`)}
              </button>
            ))}
          </fieldset>
          <fieldset disabled={moving || dry}>
            <legend>{t('open.bubble')}</legend>
            {openBench.gases.map((gas) => (
              <button key={gas} type="button" onClick={() => perform({ type: 'bubble', gas })}>
                {openBench.formula(gas)}
              </button>
            ))}
          </fieldset>
          <fieldset disabled={moving || empty}>
            <legend>{t('open.test')}</legend>
            {openBench.gasTests.map((test: GasTest) => (
              <button key={test} type="button" onClick={() => perform({ type: 'test', test })}>
                {t(`open.test.${test}`)}
              </button>
            ))}
          </fieldset>
        </section>

        <section className="practical-dock open-bench__result" aria-label={t('open.result')}>
          <div aria-live="polite">
            <h2>{t(empty ? 'open.ready' : 'open.see')}</h2>
            {empty ? (
              <p>{t('open.ready_text')}</p>
            ) : (
              <ul>
                {outcome.sights.map((sight, i) => (
                  <li key={i}>{sightText(sight, t, number)}</li>
                ))}
                {outcome.heat === null && <li className="hint-text">{t('open.heat_unknown')}</li>}
              </ul>
            )}
            {outcome.warnings.map((w) => (
              <p key={w} className="open-bench__warning">
                <Icon name="shield" size={16} /> {t(`open.warning.${w}`)}
              </p>
            ))}
            {outcome.notModelled.map((pair) => (
              <p key={pair.join()} className="open-bench__unknown">
                <Icon name="alert" size={16} /> {t('open.not_modelled', { pair: pair.join(' + ') })}
              </p>
            ))}
          </div>
          {outcome.equations.length > 0 && (
            <>
              <h3>{t('open.why')}</h3>
              {outcome.equations.map((e) => (
                <p key={e.text} className="practical-equation">
                  {e.text}
                </p>
              ))}
              {outcome.limiting.map((l) => (
                <p key={l.used}>{t('open.limiting', l)}</p>
              ))}
            </>
          )}
          {solids.length > 0 && (
            <p>
              {t('open.solids')} {solids.map((s) => `${s.formula}(s) ${number.format(s.grams)} g`).join(', ')}
            </p>
          )}
          <details>
            <summary>{t('open.how')}</summary>
            <p>{t('open.how_text')}</p>
            <ul>
              {[...new Set(outcome.equations.map((e) => e.source))].map((id) => {
                const source = openBench.source(id);
                return (
                  <li key={id}>
                    {id === 'fitted' ? t('open.fitted') : source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> : source.title}
                  </li>
                );
              })}
            </ul>
          </details>
        </section>
      </div>

      <aside className="practical-side open-bench__side">
        <div className="open-bench__vessels">
          {vessels.map((v, i) => (
            <button key={i} type="button" aria-pressed={i === active} disabled={moving} onClick={() => { setLast(null); setError(null); keep({ ...book, state: { ...book.state, active: i } }); }}>
              {t('open.vessel_named', { kind: t(`open.kind.${v.kind}`), number: i + 1 })}
            </button>
          ))}
          {vessels.length < MOST_VESSELS && (
            <button type="button" disabled={moving} onClick={() => settle({ active: vessels.length, vessels: [...vessels, { kind: vessel.kind, actions: [] }] })}>
              + {t('open.new_vessel')}
            </button>
          )}
        </div>
        {empty && (
          <label className="open-bench__kind">
            {t('open.vessel')}
            <select value={vessel.kind} onChange={(e) => settle(withActions([], e.target.value as VesselKind))}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`open.kind.${k}`)} ({openBench.capacity[k]} cm³)
                </option>
              ))}
            </select>
          </label>
        )}

        <form
          className="open-bench__add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!moving) perform({ type: 'add', reagent: reagent.id, amount: dose, ...(reagent.strengths ? { strength: strong! } : {}) });
          }}
        >
          <h2>
            {nameOf(reagent)} {reagent.formula && <small>{openBench.formula(reagent.formula)}</small>}
          </h2>
          {reagent.danger && <p className="open-bench__danger">{reagent.danger.map((d) => t(`open.danger.${d}`)).join(' · ')}</p>}
          {reagent.strengths && reagent.strengths.length > 1 && (
            <label>
              {t('open.strength')}
              <select value={strong} onChange={(e) => setStrength(Number(e.target.value))}>
                {reagent.strengths.map((s) => (
                  <option key={s} value={s}>
                    {number.format(s)} mol dm⁻³{s >= 10 ? ` (${t('open.concentrated')})` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label htmlFor={ids.amount}>{t(`open.how_much_${unitOf(reagent)}`)}</label>
          <div className="open-bench__amounts">
            {amountsFor(reagent, vessel.kind).map((a) => (
              <button key={a} type="button" aria-pressed={dose === a} onClick={() => setAmount(String(a))}>
                {number.format(a)}
              </button>
            ))}
            <input id={ids.amount} type="number" inputMode="decimal" min="0" step="any" value={amount === '' ? dose : amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <button type="submit" className="button button--primary" disabled={moving}>
            <Icon name="flask" size={18} /> {t('open.add')}
          </button>
          {error && (
            <p role="alert" className="practical-dock__error">
              <Icon name="alert" size={18} /> {t(error)}
            </p>
          )}
        </form>

        <div className="open-bench__shelf">
          <label htmlFor={ids.search}>{t('open.shelf')}</label>
          <input id={ids.search} type="search" value={query} placeholder={t('open.search')} onChange={(e) => setQuery(e.target.value)} />
          {preset.reagents.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {t('open.all_chemicals')}
            </label>
          )}
          <div className="open-bench__list">
            {GROUPS.map((group) => {
              const items = shelf.filter((r) => r.group === group);
              return items.length ? (
                <section key={group}>
                  <h3>{t(`open.group.${group}`)}</h3>
                  {items.map((r) => (
                    <button key={r.id} type="button" aria-pressed={r.id === chosen} onClick={() => choose(r.id)}>
                      {nameOf(r)} {r.formula && <small>{openBench.formula(r.formula)}</small>}
                    </button>
                  ))}
                </section>
              ) : null;
            })}
            {shelf.length === 0 && <p>{t('open.none_found')}</p>}
          </div>
        </div>

        {!empty && (
          <div className="open-bench__history">
            <h3>{t('open.done')}</h3>
            <ol>
              {vessel.actions.map((a, i) => (
                <li key={i}>{say(a)}</li>
              ))}
            </ol>
            <div>
              <button type="button" className="button" disabled={moving} onClick={() => settle(withActions(vessel.actions.slice(0, -1)))}>
                {t('open.undo')}
              </button>
              <button type="button" className="button" disabled={moving || !solids.length || dry} onClick={() => perform({ type: 'filter' })}>
                {t('open.filter')}
              </button>
              <button type="button" className="button" disabled={moving} onClick={() => settle(withActions([]))}>
                {t('open.empty')}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
