import type { TeachingDefinition } from '@vlab/contracts';
import {
  handbookPractice,
  teachingPractice,
  type HandbookAction,
  type HandbookRun,
  type TeachingAction,
  type TeachingRun,
} from '../engine/localAdapter';
import { emptyPracticeJourney, type PracticeJourneyState } from './practiceJourney';
import type { SessionStore, SessionStoreState } from './sessionStore';

/**
 * Keeps practice work through a page refresh. Browser session storage only: it ends with the
 * tab, which suits shared school computers, and it is bound to the signed-in student.
 *
 * Only the accepted actions are stored. Reopening replays them through the engine, so a
 * changed or outdated record can never produce a result the engine would not give.
 */
export const PRACTICE_KEY = 'vlab.practice.v1';
type Saved = {
  user: string;
  locale: SessionStoreState['locale'];
  open: { view: 'handbook_lab'; number: number } | { view: 'teaching_lab'; key: string } | { view: 'open_lab' } | null;
  journeys: Record<string, PracticeJourneyState>;
  handbook: Record<string, HandbookAction[]>;
  teaching: Record<string, { definition: TeachingDefinition; actions: TeachingAction[] }>;
};

/** Typing notes records every pause; only the latest text matters. */
const compact = <A extends { type: string }>(actions: readonly A[]): A[] => {
  const last = actions.map((a) => a.type).lastIndexOf('notes');
  return actions.filter((a, i) => a.type !== 'notes' || i === last);
};

export function snapshot(state: SessionStoreState, user: string): Saved {
  const definitions = new Map(
    [...teachingPractice.bundled, ...state.teaching.authored, state.teaching.active]
      .filter((d): d is TeachingDefinition => d !== null)
      .map((d) => [`${d.id}@${d.revision}`, d]),
  );
  return {
    user,
    locale: state.locale,
    open:
      state.view === 'handbook_lab' && state.handbookLab.active !== null
        ? { view: 'handbook_lab', number: state.handbookLab.active }
        : state.view === 'teaching_lab' && state.teaching.active
          ? {
              view: 'teaching_lab',
              key: `${state.teaching.active.id}@${state.teaching.active.revision}`,
            }
          : state.view === 'open_lab'
            ? { view: 'open_lab' }
            : null,
    journeys: state.practiceJourneys,
    handbook: Object.fromEntries(
      Object.values(state.handbookLab.runs).map((run) => [
        run.number,
        compact(run.events.map((e) => e.action)),
      ]),
    ),
    teaching: Object.fromEntries(
      Object.entries(state.teaching.runs).flatMap(([key, run]) => {
        const definition = definitions.get(key);
        return definition
          ? [
              [
                key,
                {
                  definition,
                  actions: compact(run.events.filter((e) => e.accepted).map((e) => e.action)),
                },
              ] as const,
            ]
          : [];
      }),
    ),
  };
}

const replayHandbook = (number: number, actions: readonly HandbookAction[]): HandbookRun => {
  let run = handbookPractice.create(number);
  for (const action of actions) {
    const next = handbookPractice.dispatch(run, action, run.sequence);
    if (!next.accepted) break;
    run = next.state;
  }
  return run;
};
const replayTeaching = (
  definition: TeachingDefinition,
  actions: readonly TeachingAction[],
): TeachingRun => {
  let run = teachingPractice.create(definition);
  for (const action of actions) {
    const next = teachingPractice.dispatch(definition, run, action, run.sequence);
    if (!next.accepted) break;
    run = next.state;
  }
  return run;
};

/** Returns false, and forgets the record, when it is not this student's or cannot be used. */
export function restorePractice(store: SessionStore, storage: Storage, user: string): boolean {
  try {
    const text = storage.getItem(PRACTICE_KEY);
    if (!text) return false;
    const saved = JSON.parse(text) as Saved;
    if (saved.user !== user) throw new Error('another student');
    const handbook = Object.fromEntries(
      Object.entries(saved.handbook)
        .filter(([number]) => handbookPractice.models.has(Number(number)))
        .map(([number, actions]) => [number, replayHandbook(Number(number), actions)]),
    );
    const definitions = new Map<string, TeachingDefinition>();
    const teaching = Object.fromEntries(
      Object.entries(saved.teaching).flatMap(([key, entry]) => {
        const definition =
          teachingPractice.bundled.find((d) => `${d.id}@${d.revision}` === key) ??
          teachingPractice.parse(entry.definition);
        if (`${definition.id}@${definition.revision}` !== key) return [];
        definitions.set(key, definition);
        return [[key, replayTeaching(definition, entry.actions)] as const];
      }),
    );
    const open = saved.open;
    const active = open?.view === 'teaching_lab' ? (definitions.get(open.key) ?? null) : null;
    const number =
      open?.view === 'handbook_lab' && handbook[open.number] ? open.number : null;
    store.setState((s) => ({
      locale: saved.locale === 'si' ? 'si' : 'en',
      practiceJourneys: Object.fromEntries(
        Object.entries(saved.journeys).map(([key, journey]) => [
          key,
          { ...emptyPracticeJourney(), ...journey },
        ]),
      ),
      handbookLab: { ...s.handbookLab, runs: handbook, active: number },
      teaching: { ...s.teaching, runs: teaching, active },
      ...(active
        ? { view: 'teaching_lab' as const }
        : number !== null
          ? { view: 'handbook_lab' as const }
          : open?.view === 'open_lab'
            ? { view: 'open_lab' as const }
            : {}),
    }));
    return true;
  } catch {
    forgetPractice(storage);
    return false;
  }
}

export const forgetPractice = (storage: Storage) => {
  try {
    storage.removeItem(PRACTICE_KEY);
  } catch {
    // Blocked storage: nothing was kept.
  }
};

/** Saves a moment after each change; returns the function that stops saving. */
export function keepPractice(store: SessionStore, storage: Storage, user: string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    timer = undefined;
    try {
      storage.setItem(PRACTICE_KEY, JSON.stringify(snapshot(store.getState(), user)));
    } catch {
      // Storage full or blocked: practice still works, it just will not survive a refresh.
    }
  };
  const flush = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      save();
    }
  };
  const stop = store.subscribe((now, before) => {
    if (
      now.practiceJourneys === before.practiceJourneys &&
      now.handbookLab === before.handbookLab &&
      now.teaching === before.teaching &&
      now.view === before.view &&
      now.locale === before.locale
    )
      return;
    clearTimeout(timer);
    timer = setTimeout(save, 300);
  });
  window.addEventListener('pagehide', flush);
  return () => {
    stop();
    flush();
    window.removeEventListener('pagehide', flush);
  };
}
