import type { Mode } from '@vlab/contracts';
import type { VesselAction, VesselKind } from '../engine/localAdapter';

export const PRACTICE_TABS = ['steps', 'results', 'notes', 'questions', 'guide'] as const;
export type PracticeTab = (typeof PRACTICE_TABS)[number];

/** Free work on the open bench: only the actions; the engine works the results out again. */
export interface ExploreState {
  vessels: { kind: VesselKind; actions: VesselAction[] }[];
  active: number;
}

/** Learner writing, mode and place in the practical; never an input to the chemistry. */
export interface PracticeJourneyState {
  stage: 'start' | 'bench' | 'explore' | 'report';
  mode: Mode;
  tab: PracticeTab;
  safety: boolean;
  prelab: Record<string, string>;
  reflection: Record<string, string>;
  prediction: string;
  /** Actions the engine refused and hints used in manual practice; shown, never graded. */
  mistakes: number;
  hints: number;
  explore: ExploreState | null;
}
export const emptyPracticeJourney = (): PracticeJourneyState => ({
  stage: 'start',
  mode: 'guided',
  tab: 'steps',
  safety: false,
  prelab: {},
  reflection: {},
  prediction: '',
  mistakes: 0,
  hints: 0,
  explore: null,
});
