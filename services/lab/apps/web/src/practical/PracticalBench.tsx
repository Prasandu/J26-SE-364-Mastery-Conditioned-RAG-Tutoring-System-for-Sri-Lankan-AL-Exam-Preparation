/**
 * The one student screen for every practical on the shared bench: start, bench and report.
 * It sends ordinary commands to the practical's deterministic engine and shows what the
 * engine accepted; the three modes differ only in who chooses the next action.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Mode } from '@vlab/contracts';
import { CapabilityNote } from '../components/CapabilityNote';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Icon, type IconName } from '../components/ui/Icon';
import { WrittenAnswerCheck } from '../components/WrittenAnswerCheck';
import { PRACTICE_TABS, type ExploreState, type PracticeJourneyState, type PracticeTab } from '../store/practiceJourney';
import { Bench2D } from './Bench2D';
import { BenchStage } from './BenchStage';
import { Choices, Readings } from './Fields';
import { OpenBench } from './OpenBench';
import { presetFor } from './openPresets';
import { ResultsPanel, ResultView, TrialView } from './Results';
import { extentOf, heightOf, sceneAfter, type Vec3 } from './benchModel';
import type { Command, Moment, Outcome, Practical } from './practical';
import { useBenchFrame } from './useBenchFrame';

const MODES: readonly { mode: Mode; icon: IconName }[] = [
  { mode: 'automatic', icon: 'play' },
  { mode: 'guided', icon: 'compass' },
  { mode: 'manual', icon: 'hand' },
];
const TAB_ICON: Record<PracticeTab, IconName> = {
  steps: 'clipboard',
  results: 'check',
  notes: 'book',
  questions: 'chat',
  guide: 'layers',
};

export interface PracticalBenchProps<R> {
  practical: Practical<R>;
  run: R;
  journey: PracticeJourneyState;
  update: (patch: Partial<PracticeJourneyState>) => void;
  /** Applies a command to the student's own run; returns the reason when it was refused. */
  act: (command: Command) => { accepted: boolean; error: string | null };
  onBack: () => void;
  backLabel: string;
  /** Extra controls for a preview (for example "Add to library"). */
  banner?: ReactNode;
  /** A quiet way from the start screen to something more, when the practical has it. */
  more?: ReactNode;
}

/** Sets every reading from the simulated instrument, then carries out the next step. */
function demoStep<R>(practical: Practical<R>, run: R): Outcome<R> {
  const moment = practical.moment(run);
  const next = moment.steps[moment.step];
  let result: Outcome<R> = practical.apply(run, { type: 'safety' });
  for (const field of moment.fields)
    if (result.accepted && field.simulated !== null)
      result = practical.apply(result.run, { type: 'set', id: field.id, value: field.simulated });
  if (!result.accepted || !next) return result;
  return practical.apply(result.run, { type: 'step', stepId: next.id, toolId: next.toolId });
}

/** Same order for everyone on every visit, but not the order of the procedure. */
const shuffled = <T extends { id: string }>(list: readonly T[]): T[] => {
  const key = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  return [...list].sort((a, b) => key(a.id) - key(b.id));
};

export function PracticalBench<R>(props: PracticalBenchProps<R>) {
  const { journey, practical, backLabel, onBack, banner, update } = props;
  const { t, i18n } = useTranslation();
  const main = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const stage = useRef(journey.stage);
  const preset = presetFor(practical.number);
  const saveExplore = useCallback((explore: ExploreState) => update({ explore }), [update]);
  useEffect(() => {
    if (stage.current !== journey.stage) {
      main.current?.focus({ preventScroll: true });
      page.current?.scrollIntoView?.({ block: 'start' });
    }
    stage.current = journey.stage;
  }, [journey.stage]);
  return (
    <div ref={page} className={`practical practical--${journey.stage}`}>
      <header className="practical__header">
        <button type="button" className="button practical__back" onClick={onBack}>
          <Icon name="arrow" size={18} /> {backLabel}
        </button>
        <h1>{practical.title}</h1>
        {journey.stage !== 'start' && (
          <div className="practical__modes" role="group" aria-label={t('ui.mode.legend')}>
            {MODES.map(({ mode, icon }) => (
              <button
                key={mode}
                type="button"
                aria-pressed={journey.stage === 'bench' && journey.mode === mode}
                onClick={() => update({ mode, stage: 'bench' })}
              >
                <Icon name={icon} size={16} /> {t(`practical.mode.${mode}`)}
              </button>
            ))}
            {preset && (
              <button type="button" aria-pressed={journey.stage === 'explore'} onClick={() => update({ stage: 'explore' })}>
                <Icon name="flask" size={16} /> {t('open.explore')}
              </button>
            )}
          </div>
        )}
        <LanguageSwitcher />
      </header>
      {banner}
      <main id="main" ref={main} tabIndex={-1} className="practical__main">
        {i18n.language === 'si' && (
          <p className="practical__draft">{t('ui.handbook.translation_draft')}</p>
        )}
        {journey.stage === 'start' ? (
          <Start {...props} />
        ) : journey.stage === 'explore' && preset ? (
          <OpenBench preset={preset} saved={journey.explore} onSave={saveExplore} />
        ) : journey.stage === 'report' ? (
          <Report {...props} />
        ) : journey.mode === 'automatic' ? (
          <Demonstration key={`${practical.key}:demo`} {...props} />
        ) : (
          <Practice key={journey.mode} {...props} />
        )}
      </main>
    </div>
  );
}

const Bullets = ({ items }: { items: readonly string[] }) => (
  <ul>
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

function Start<R>({ practical, run, journey, update, act, more }: PracticalBenchProps<R>) {
  const { t } = useTranslation();
  const moment = useMemo(() => practical.moment(run), [practical, run]);
  const rest = useMemo(() => sceneAfter(moment.bench, 0), [moment.bench]);
  const begun = moment.step > 0 || moment.trials.length > 0;
  const ready = journey.mode === 'automatic' || journey.safety;
  return (
    <div className="practical-start">
      <section className="practical-start__picture" aria-hidden="true" inert>
        <Bench2D frame={{ scene: rest, effects: [] }} rest={rest} extent={extentOf([rest])} hint={null} selected={null} onPick={() => undefined} label="" />
        <span>{practical.unit}</span>
      </section>
      <section className="practical-start__plan">
        <div>
          <h2>{t('practical.aim')}</h2>
          <Bullets items={practical.aims} />
        </div>
        <fieldset className="practical-modes">
          <legend>{t('practical.choose_mode')}</legend>
          {MODES.map(({ mode, icon }) => (
            <label key={mode} className={journey.mode === mode ? 'is-chosen' : ''}>
              <input
                type="radio"
                name="practical-mode"
                value={mode}
                checked={journey.mode === mode}
                onChange={() => update({ mode })}
              />
              <Icon name={icon} size={24} />
              <strong>{t(`practical.mode.${mode}`)}</strong>
              <span>{t(`practical.mode.${mode}.about`)}</span>
            </label>
          ))}
        </fieldset>
        <div className="practical-start__safety">
          <h2>
            <Icon name="shield" size={18} /> {t('teaching.safety')}
          </h2>
          <Bullets items={practical.safety} />
          <label className="check">
            <input
              type="checkbox"
              checked={journey.safety}
              onChange={(e) => update({ safety: e.target.checked })}
            />
            {t('labs.safety_ack')}
          </label>
        </div>
        <button
          type="button"
          className="button button--primary practical-start__go"
          disabled={!ready}
          onClick={() => {
            if (journey.mode === 'automatic' || act({ type: 'safety' }).accepted)
              update({ stage: 'bench', tab: 'steps' });
          }}
        >
          <Icon name="play" size={18} />
          {t(begun && journey.mode !== 'automatic' ? 'practical.continue' : 'practical.start')}
        </button>
        {!ready && <p className="hint-text">{t('practical.tick_safety')}</p>}
        {presetFor(practical.number) && (
          <div className="practical-start__explore">
            <p>{t('open.explore_about')}</p>
            <button type="button" className="button" disabled={!journey.safety} onClick={() => update({ stage: 'explore' })}>
              <Icon name="flask" size={18} /> {t('open.explore')}
            </button>
          </div>
        )}
      </section>
      <details className="practical-start__more">
        <summary>{t('practical.before_you_start')}</summary>
        <Questions kind="prelab" prompts={practical.prelab} journey={journey} update={update} />
      </details>
      <details className="practical-start__more">
        <summary>{t('practical.tab.guide')}</summary>
        <Guide practical={practical} moment={moment} />
      </details>
      {more}
    </div>
  );
}

function Stage({
  moment,
  hint,
  selected,
  onPick,
  label,
  speed,
  onMoving,
}: {
  moment: Moment;
  hint: string | null;
  selected: string | null;
  onPick: (id: string) => void;
  label: string;
  speed?: number;
  onMoving?: (moving: boolean) => void;
}) {
  const { frame, rest, extent, moving } = useBenchFrame(moment.bench, moment.step, speed);
  useEffect(() => onMoving?.(moving), [moving, onMoving]);
  const main = rest.items.find((i) => i.id === moment.bench.mainId);
  const near = useMemo<Vec3 | null>(() => (main ? [main.x, main.y + heightOf(main.kind) * 0.45, main.z] : null), [main]);
  return (
    <BenchStage
      frame={frame}
      rest={rest}
      extent={extent}
      hint={moving ? null : hint}
      selected={selected}
      onPick={onPick}
      label={label}
      near={near}
    />
  );
}

const Progress = ({ moment }: { moment: Moment }) => {
  const { t } = useTranslation();
  return (
    <div className="practical-progress">
      <progress value={moment.step} max={moment.steps.length} aria-label={t('practical.progress')} />
      <span>{t('practical.step_of', { current: Math.min(moment.step + 1, moment.steps.length), total: moment.steps.length })}</span>
    </div>
  );
};

/** Watch: the same engine actions a student would take, on a throwaway run. */
function Demonstration<R>(props: PracticalBenchProps<R>) {
  const { practical, journey, update } = props;
  const { t } = useTranslation();
  const [run, setRun] = useState<R>(() => practical.create());
  const [playing, setPlaying] = useState(true);
  const [moving, setMoving] = useState(false);
  const [speed, setSpeed] = useState(1);
  const moment = useMemo(() => practical.moment(run), [practical, run]);
  const finished = moment.step >= moment.steps.length;
  const advance = () =>
    setRun((current) => {
      const next = demoStep(practical, current);
      return next.accepted ? next.run : current;
    });
  useEffect(() => {
    if (!playing || moving || finished) return;
    const timer = window.setTimeout(
      () =>
        setRun((current) => {
          const next = demoStep(practical, current);
          return next.accepted ? next.run : current;
        }),
      (moment.step === 0 ? 1600 : 2200) / speed,
    );
    return () => window.clearTimeout(timer);
  }, [playing, moving, finished, moment.step, practical, speed]);
  const shown = moment.steps[Math.max(0, moment.step - 1)]!;
  const upcoming = moment.steps[moment.step];
  return (
    <div className="practical-bench-layout">
      <div>
        <Stage moment={moment} hint={upcoming?.toolId ?? null} selected={null} onPick={() => undefined} label={t('practical.bench')} speed={speed} onMoving={setMoving} />
        <section className="practical-dock" aria-label={t('practical.demonstration')}>
          <Progress moment={moment} />
          <div aria-live="polite" className="practical-dock__step">
            <h2>{moment.step === 0 ? t('practical.demo_ready') : shown.title}</h2>
            <p>{moment.step === 0 ? upcoming?.title : shown.instruction}</p>
          </div>
          {finished && moment.result && <ResultView result={moment.result} />}
          <div className="practical-dock__actions">
            {finished ? (
              <button type="button" className="button button--primary" onClick={() => update({ mode: 'guided', stage: journey.safety ? 'bench' : 'start' })}>
                <Icon name="compass" size={18} /> {t('practical.try_yourself')}
              </button>
            ) : (
              <>
                <button type="button" className="button button--primary" onClick={() => setPlaying((p) => !p)}>
                  {t(playing ? 'practical.pause' : 'practical.play')}
                </button>
                <button type="button" className="button" disabled={moving} onClick={advance}>
                  {t('practical.next')}
                </button>
              </>
            )}
            <button
              type="button"
              className="button"
              onClick={() => {
                setRun(practical.create());
                setPlaying(true);
              }}
            >
              {t('practical.restart')}
            </button>
            <label className="practical-speed">
              {t('practical.speed')}
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {[0.5, 1, 2].map((s) => (
                  <option key={s} value={s}>
                    ×{s}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {moment.step === 0 && moment.setup.length > 0 && (
            <Choices
              fields={moment.setup}
              disabled={false}
              onSet={(id, value) => {
                const next = practical.apply(run, { type: 'set', id, value });
                if (next.accepted) setRun(next.run);
              }}
            />
          )}
        </section>
      </div>
      <Side {...props} moment={moment} showSteps />
    </div>
  );
}

/** Do it: guided shows the next step; manual leaves the choice to the student. */
function Practice<R>(props: PracticalBenchProps<R>) {
  const { practical, run, journey, update, act } = props;
  const { t } = useTranslation();
  const guided = journey.mode === 'guided';
  const moment = useMemo(() => practical.moment(run), [practical, run]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hinted, setHinted] = useState(-1);
  const next = moment.steps[moment.step];
  const instrument = moment.bench.items.find((i) => i.id === selected);
  const label = (id: string | undefined) => moment.bench.items.find((i) => i.id === id)?.label ?? '';
  const say = (key: string | null) => setError(key ? t(key) : null);

  const set = (id: string, value: string | number) => say(act({ type: 'set', id, value }).error);
  const perform = (stepId: string, toolId: string) => {
    const done = act({ type: 'step', stepId, toolId });
    if (!done.accepted) {
      if (!guided && !/reading|measurements|temperature|invalid_input|choice_needed/.test(done.error ?? '')) {
        update({ mistakes: journey.mistakes + 1 });
        setError(t('practical.not_now'));
      } else say(done.error);
      return;
    }
    setError(null);
    setSelected(null);
    // The last step completes the trial; saving it needs no extra click.
    if (moment.step + 1 === moment.steps.length) act({ type: 'record' });
  };
  const pick = (id: string) => {
    setError(null);
    if (guided && next && id === next.toolId && moment.fields.every((f) => f.value !== null))
      perform(next.id, next.toolId);
    else if (guided && next && id !== next.toolId)
      setError(t('practical.use_instead', { instrument: label(next.toolId) }));
    else setSelected(id);
  };
  const choices = selected
    ? shuffled(moment.steps.filter((s, i) => s.toolId === selected && i >= moment.step))
    : [];
  const enough = moment.trials.length >= moment.trialsNeeded;
  const hinting = !guided && hinted === moment.step;
  const waiting = moment.fields.some((f) => f.value === null);
  const deciding = waiting && moment.fields.some((f) => f.help !== undefined);

  return (
    <div className="practical-bench-layout">
      <div>
        <Stage
          moment={moment}
          hint={(guided || hinting) && next && !moment.completed ? next.toolId : null}
          selected={selected}
          onPick={pick}
          label={t('practical.bench')}
        />
        <section className="practical-dock" aria-label={t(`practical.mode.${journey.mode}`)}>
          <Progress moment={moment} />
          {moment.step === 0 && moment.setup.length > 0 && !moment.completed && (
            <div className="practical-dock__setup">
              <h2>{t('practical.choose_sample')}</h2>
              <Choices fields={moment.setup} disabled={false} onSet={set} />
            </div>
          )}
          {moment.result ? (
            <div className="practical-dock__step" aria-live="polite">
              <h2>{t('practical.trial_done')}</h2>
              <ResultView result={moment.result} />
              {!guided && (
                <p className="hint-text">
                  {t('practical.manual_summary', { mistakes: journey.mistakes, hints: journey.hints })}
                </p>
              )}
              <div className="practical-dock__actions">
                {!enough && (
                  <p>{t('practical.trials_needed', { done: moment.trials.length, total: moment.trialsNeeded })}</p>
                )}
                <button
                  type="button"
                  className={enough ? 'button button--primary' : 'button'}
                  disabled={!enough}
                  onClick={() => {
                    const done = moment.completed ? { accepted: true, error: null } : act({ type: 'finish' });
                    say(done.error);
                    if (done.accepted) update({ stage: 'report' });
                  }}
                >
                  <Icon name="check" size={18} /> {t('practical.finish')}
                </button>
                <button
                  type="button"
                  className={enough ? 'button' : 'button button--primary'}
                  onClick={() => say(act({ type: 'new_trial' }).error)}
                >
                  {t('practical.another_trial')}
                </button>
              </div>
            </div>
          ) : guided && next ? (
            <div className="practical-dock__step">
              <div aria-live="polite">
                <h2>{next.title}</h2>
                {next.instruction && <p>{next.instruction}</p>}
                <p className="practical-dock__tool">
                  <Icon name="hand" size={16} /> {t('practical.use_tool', { instrument: label(next.toolId) })}
                </p>
              </div>
              <Readings fields={moment.fields} onSet={set} helped />
              <div className="practical-dock__actions">
                <button type="button" className="button button--primary" disabled={waiting} onClick={() => perform(next.id, next.toolId)}>
                  <Icon name="play" size={18} /> {t('practical.do_step')}
                </button>
              </div>
            </div>
          ) : (
            next && (
              <div className="practical-dock__step">
                <div aria-live="polite">
                  <h2>{instrument ? instrument.label : t('practical.pick_instrument')}</h2>
                  {hinting && (
                    <p className="practical-dock__tool">
                      {t('practical.hint_text', { step: next.title, instrument: label(next.toolId) })}
                    </p>
                  )}
                  {!instrument && <p>{t('practical.manual_help')}</p>}
                  {instrument && !choices.length && <p>{t('practical.nothing_left')}</p>}
                </div>
                {instrument && selected === next.toolId && <Readings fields={moment.fields} onSet={set} helped={hinting} />}
                <div className="practical-dock__actions">
                  {choices.map((choice) => (
                    <button key={choice.id} type="button" className="button button--primary" disabled={deciding && choice.id === next.id} onClick={() => perform(choice.id, choice.toolId)}>
                      {choice.title}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="button"
                    disabled={hinting}
                    onClick={() => {
                      setHinted(moment.step);
                      update({ hints: journey.hints + 1 });
                    }}
                  >
                    {t('ui.practice.hint')}
                  </button>
                </div>
              </div>
            )
          )}
          {error && (
            <p role="alert" className="practical-dock__error">
              <Icon name="alert" size={18} /> {error}
            </p>
          )}
          {!moment.result && (
            <details className="practical-tray" open={!guided}>
              <summary>{t('practical.instruments')}</summary>
              <div>
                {moment.bench.items.map((item) => (
                  <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => pick(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
            </details>
          )}
        </section>
      </div>
      <Side {...props} moment={moment} showSteps={guided} />
    </div>
  );
}

function Side<R>({
  practical,
  moment,
  journey,
  update,
  act,
  showSteps,
}: PracticalBenchProps<R> & { moment: Moment; showSteps: boolean }) {
  const { t } = useTranslation();
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <aside className="practical-side">
      <div role="tablist" aria-label={t('practical.panels')}>
        {PRACTICE_TABS.map((tab, i) => (
          <button
            key={tab}
            ref={(el) => {
              keys.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`practical-tab-${tab}`}
            aria-controls="practical-panel"
            aria-selected={journey.tab === tab}
            tabIndex={journey.tab === tab ? 0 : -1}
            onClick={() => update({ tab })}
            onKeyDown={(e) => {
              const turn = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
              if (!turn) return;
              const to = (i + turn + PRACTICE_TABS.length) % PRACTICE_TABS.length;
              update({ tab: PRACTICE_TABS[to]! });
              keys.current[to]?.focus();
            }}
          >
            <Icon name={TAB_ICON[tab]} size={17} /> {t(`practical.tab.${tab}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="practical-panel" aria-labelledby={`practical-tab-${journey.tab}`} tabIndex={0}>
        {journey.tab === 'steps' ? (
          <ol className="practical-steps">
            {moment.steps
              .filter((_, i) => showSteps || i < moment.step)
              .map((step, i) => (
                <li key={step.id} className={i < moment.step ? 'is-done' : i === moment.step ? 'is-now' : ''} aria-current={i === moment.step ? 'step' : undefined}>
                  <strong>{step.title}</strong>
                  {i <= moment.step && step.instruction && <p>{step.instruction}</p>}
                </li>
              ))}
            {!showSteps && moment.step < moment.steps.length && (
              <li className="practical-steps__rest">{t('practical.steps_hidden', { count: moment.steps.length - moment.step })}</li>
            )}
          </ol>
        ) : journey.tab === 'results' ? (
          <ResultsPanel moment={moment} />
        ) : journey.tab === 'notes' ? (
          <Notes value={moment.notes} onSave={(value) => act({ type: 'notes', value })} />
        ) : journey.tab === 'questions' ? (
          <>
            <h3>{t('teaching.pre_lab')}</h3>
            <Questions kind="prelab" prompts={practical.prelab} journey={journey} update={update} />
            <h3>{t('teaching.post_lab')}</h3>
            <Questions kind="reflection" prompts={practical.postlab} journey={journey} update={update} />
          </>
        ) : (
          <Guide practical={practical} moment={moment} />
        )}
      </div>
    </aside>
  );
}

function Notes({ value, onSave }: { value: string; onSave: (value: string) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(value);
  const latest = useRef({ draft, value, onSave });
  useEffect(() => {
    latest.current = { draft, value, onSave };
  });
  // Saved after a short pause in typing, and when the panel closes.
  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => onSave(draft), 600);
    return () => window.clearTimeout(timer);
  }, [draft, value, onSave]);
  useEffect(
    () => () => {
      const now = latest.current;
      if (now.draft !== now.value) now.onSave(now.draft);
    },
    [],
  );
  return (
    <div className="practical-notes">
      <label htmlFor="practical-notes">{t('labs.notes')}</label>
      <textarea id="practical-notes" rows={14} maxLength={20000} value={draft} onChange={(e) => setDraft(e.target.value)} />
      <small>{t('practical.saved_here')}</small>
    </div>
  );
}

function Questions({
  kind,
  prompts,
  journey,
  update,
}: {
  kind: 'prelab' | 'reflection';
  prompts: readonly string[];
  journey: PracticeJourneyState;
  update: (patch: Partial<PracticeJourneyState>) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="practical-questions">
      {prompts.map((prompt, i) => (
        <div key={i}>
          <label>
            {i + 1}. {prompt}
            <textarea rows={3} maxLength={4000} value={journey[kind][i] ?? ''} onChange={(e) => update({ [kind]: { ...journey[kind], [i]: e.target.value } })} />
          </label>
          <WrittenAnswerCheck value={journey[kind][i] ?? ''} />
        </div>
      ))}
      {kind === 'prelab' && (
        <label>
          {t('ui.journey.prediction')}
          <textarea rows={2} maxLength={4000} value={journey.prediction} onChange={(e) => update({ prediction: e.target.value })} />
        </label>
      )}
    </div>
  );
}

function Guide<R>({ practical, moment }: { practical: Practical<R>; moment: Moment }) {
  const { t } = useTranslation();
  return (
    <div className="practical-guide">
      {practical.notices.map((notice) => (
        <p key={notice} className="practical-guide__notice">
          {notice}
        </p>
      ))}
      <h3>{t('practical.background')}</h3>
      <p>{practical.background}</p>
      {practical.equations.length > 0 && <p className="practical-equation">{practical.equations.join('\n')}</p>}
      <h3>{t('teaching.instruments')}</h3>
      <Bullets items={[...new Set(moment.bench.items.map((i) => i.label))]} />
      {practical.materials.length > 0 && (
        <>
          <h3>{t('teaching.chemicals')}</h3>
          <Bullets items={practical.materials} />
        </>
      )}
      <h3>{t('teaching.safety')}</h3>
      <Bullets items={practical.safety} />
      <h3>{t('teaching.scope')}</h3>
      <p>{practical.limitation}</p>
      <CapabilityNote capability={practical.capability} />
      <h3>{t('teaching.sources')}</h3>
      <ul>
        {practical.citations.map((c, i) => (
          <li key={i}>
            {c.text}
            {c.url && (
              <>
                {' '}
                <a href={c.url} target="_blank" rel="noreferrer">
                  {t('teaching.open_source')}
                </a>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Report<R>({ practical, run, journey, update }: PracticalBenchProps<R>) {
  const { t } = useTranslation();
  const moment = useMemo(() => practical.moment(run), [practical, run]);
  const answers = (prompts: readonly string[], values: Record<string, string>) => (
    <dl>
      {prompts.map((prompt, i) => (
        <div key={i}>
          <dt>{prompt}</dt>
          <dd>{values[i]?.trim() || t('ui.journey.not_answered')}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <article className="practical-report">
      <div className="practical-report__actions">
        <button type="button" className="button button--primary" onClick={() => window.print()}>
          {t('practical.print')}
        </button>
        <button type="button" className="button" onClick={() => update({ stage: 'bench', tab: 'questions' })}>
          {t('practical.answer_questions')}
        </button>
      </div>
      <h2>{t('practical.report')}</h2>
      <p className="hint-text">{t('teaching.report_notice')}</p>
      <h3>{t('practical.aim')}</h3>
      <Bullets items={practical.aims} />
      {journey.prediction.trim() && (
        <>
          <h3>{t('ui.journey.prediction')}</h3>
          <p className="practical-text">{journey.prediction}</p>
        </>
      )}
      <h3>{t('practical.tab.results')}</h3>
      {moment.trials.length ? moment.trials.map((trial) => <TrialView key={trial.title} trial={trial} />) : <p>{t('practical.no_results')}</p>}
      <h3>{t('labs.notes')}</h3>
      <p className="practical-text">{moment.notes || t('ui.journey.not_answered')}</p>
      <h3>{t('teaching.pre_lab')}</h3>
      {answers(practical.prelab, journey.prelab)}
      <h3>{t('teaching.post_lab')}</h3>
      {answers(practical.postlab, journey.reflection)}
      <h3>{t('teaching.sources')}</h3>
      <Bullets items={practical.citations.map((c) => c.text)} />
    </article>
  );
}
