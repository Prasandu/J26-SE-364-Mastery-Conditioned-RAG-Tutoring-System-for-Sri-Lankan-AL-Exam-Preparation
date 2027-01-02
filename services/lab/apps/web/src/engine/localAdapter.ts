import type {
  ActionResult,
  NotebookDocument,
  SessionResource,
  SimulationState,
} from '@vlab/contracts';
import {
  applyEnvelope,
  createInitialState,
  previewEnvelope,
  projectSession,
  reportFor,
  handbookModels,
  initialHandbookRun,
  transitionHandbook,
  calculateHandbook,
  parseTeachingDefinition,
  initialTeachingRun,
  transitionTeaching,
  projectTeaching,
  teachingConcentrations,
  teachingReadings,
  simulatedReading,
  simulatedTimes,
  buildCapabilityRegistry,
  capabilityFor,
  capabilityForTeaching,
  actVessel,
  BUBBLE_GASES,
  CAPACITY,
  emptyVessel,
  GAS_TESTS,
  lookNow,
  prettyFormula,
  reagentById,
  REAGENTS,
  replayVessel,
  solidsIn,
  solutionKit,
  sourceOf,
  type OperationError,
  type HandbookAction,
  type HandbookModel,
  type HandbookRun,
  type PracticalCapability,
  type SimulationContext,
} from '@vlab/simulation-core';
import { EngineError, type EngineAdapter, type SubmitRequest } from './adapter';
import { bundledCatalogEntry } from './catalog';
import { assessment, definition } from './content';
import handbook21to30 from '../../../../content/experiments/teaching/handbook21-30.v1.json';
import handbook31to45 from '../../../../content/experiments/teaching/handbook31-45.v1.json';

export { checkWrittenAnswer, studentTextLocale } from '@vlab/simulation-core';

export const teachingPractice = {
  bundled: [...handbook21to30, ...handbook31to45].map(parseTeachingDefinition),
  parse: parseTeachingDefinition,
  create: initialTeachingRun,
  dispatch: transitionTeaching,
  project: projectTeaching,
  concentrations: teachingConcentrations,
  readings: teachingReadings,
  simulatedReading,
  simulatedTimes,
};

/** The bundled practicals own numbers 1–45; added practicals start after them. */
export const LAST_BUNDLED_PRACTICAL = Math.max(
  ...teachingPractice.bundled.map((d) => d.experimentNumber),
);
export type {
  TeachingRun,
  TeachingAction,
  TeachingError,
  TeachingTrial,
} from '@vlab/simulation-core';

/**
 * LAB-011: each bundled practical's capabilities, derived from the engines above. The UI
 * offers only what an entry says its engine supports.
 */
const capabilityRegistry = buildCapabilityRegistry({
  full: [{ definition, assessment }],
  teaching: teachingPractice.bundled,
});
export const practicalCapabilities = {
  all: capabilityRegistry,
  of: (experimentNumber: number) => capabilityFor(capabilityRegistry, experimentNumber),
  modes: (experimentNumber: number) =>
    capabilityFor(capabilityRegistry, experimentNumber)?.modes ?? [],
  /** An authored teaching definition is described from itself: it is what runs. */
  forTeaching: capabilityForTeaching,
};
export type { PracticalCapability };

/** Local-only teaching models use this same engine boundary, separately from API sessions. */
const standardSolution = solutionKit({ definition, assessment });
const kitOf = (number: number) =>
  number === standardSolution.model.number ? standardSolution : undefined;
const practiceModels: ReadonlyMap<number, HandbookModel> = new Map(
  [...handbookModels, [standardSolution.model.number, standardSolution.model] as const].sort(
    (a, b) => a[0] - b[0],
  ),
);
export const handbookPractice = {
  models: practiceModels,
  create: (number: number) => initialHandbookRun(number, practiceModels.get(number)),
  dispatch: (run: HandbookRun, action: HandbookAction, sequence: number) =>
    transitionHandbook(run, action, sequence, kitOf(run.number)),
  preview: (number: number, inputs: HandbookRun['inputs']) =>
    kitOf(number)?.calculate(inputs) ?? calculateHandbook(number, inputs),
};
export type {
  HandbookAction,
  HandbookError,
  HandbookRun,
  HandbookResult,
  HandbookModel,
} from '@vlab/simulation-core';

/** The open bench: results worked out from what is in the vessel, not looked up. */
export const openBench = {
  shelf: REAGENTS,
  reagent: (id: string) => reagentById.get(id),
  formula: prettyFormula,
  act: actVessel,
  replay: replayVessel,
  empty: emptyVessel,
  look: lookNow,
  solids: solidsIn,
  source: sourceOf,
  capacity: CAPACITY,
  gasTests: GAS_TESTS,
  gases: BUBBLE_GASES,
};
export type {
  GasTest, HeatLevel, Look, Reagent, ShelfGroup, Sight, VesselAction, VesselKind, VesselOutcome, VesselState,
} from '@vlab/simulation-core';

/**
 * Offline adapter: the engine runs in the browser with the same rules and projections as the
 * server (idempotency, expected sequence, system-action and preview rules, report gating).
 * It cannot keep hidden results secret from a determined user, because the full state lives in
 * this tab; the UI still applies the same disclosure rules.
 */
export interface LocalAdapterDeps {
  now?: () => number;
  newSessionId?: () => string;
  newSeed?: () => number;
  today?: () => string;
  ctx?: SimulationContext;
}

interface LocalSession {
  state: SimulationState;
  createdAt: number;
  createdIso: string;
  locale: SessionResource['locale'];
  byClientId: Map<string, { hash: string; response: ActionResult }>;
  notebook: { version: number; document: NotebookDocument | null; updatedAt: string | null };
}

const isoDate = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
const hashOf = (env: SubmitRequest['envelope']) =>
  JSON.stringify([env.action, env.actor, env.acknowledgedSafetyWarning]);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** Same codes the API returns for the same operation failures. */
const operationError = (code: OperationError): EngineError =>
  code === 'not_submitted'
    ? new EngineError('report_not_available', 409, false)
    : new EngineError(code, 400, false);

export const createLocalEngineAdapter = (deps: LocalAdapterDeps = {}): EngineAdapter => {
  const ctx = deps.ctx ?? { definition, assessment };
  const now = deps.now ?? (() => Date.now());
  const newSessionId = deps.newSessionId ?? (() => crypto.randomUUID());
  const newSeed = deps.newSeed ?? randomSeed;
  const today = deps.today ?? isoDate;
  const sessions = new Map<string, LocalSession>();

  const get = (sessionId: string) => {
    const s = sessions.get(sessionId);
    if (!s) throw new EngineError('not_found', 404, false);
    return s;
  };
  const envelopeFor = (s: LocalSession, req: SubmitRequest) => ({
    ...req.envelope,
    elapsedMs: Math.max(s.state.meta.elapsedMs, Math.round(now() - s.createdAt)),
  });
  const checkSequence = (s: LocalSession, expected: number) => {
    if (expected !== s.state.meta.nextSeq)
      throw new EngineError('stale_sequence', 409, false, {
        currentSequence: s.state.meta.nextSeq,
      });
  };

  return {
    kind: 'local',
    definition: ctx.definition,
    assessment: ctx.assessment,

    createSession: async (req) => {
      const sessionId = newSessionId();
      const state = createInitialState(
        {
          sessionId,
          mode: req.mode,
          guidanceLevel: req.mode === 'guided' ? (req.guidanceLevel ?? 'beginner') : null,
          seed: newSeed(),
          startedOn: today(),
        },
        ctx,
      );
      const createdAt = now();
      const session: LocalSession = {
        state,
        createdAt,
        createdIso: new Date(createdAt).toISOString(),
        locale: req.locale,
        byClientId: new Map(),
        notebook: { version: 0, document: null, updatedAt: null },
      };
      sessions.set(sessionId, session);
      return {
        session: projectSession(state, ctx),
        locale: req.locale,
        createdAt: session.createdIso,
        notebook: clone(session.notebook),
      };
    },

    submitAction: async (sessionId, req) => {
      const s = get(sessionId);
      const previous = s.byClientId.get(req.clientActionId);
      if (previous) {
        if (previous.hash !== hashOf(req.envelope))
          throw new EngineError('idempotency_key_reused', 409, false);
        return clone(previous.response);
      }
      checkSequence(s, req.expectedSequence);
      const result = applyEnvelope(s.state, envelopeFor(s, req), ctx);
      if (!result.ok) throw operationError(result.code);
      s.state = result.state;
      const lastEvent = result.view.events.at(-1);
      if (!lastEvent) throw new EngineError('invalid_response', null, false);
      const response: ActionResult = {
        event: lastEvent,
        feedback: result.feedback,
        session: result.view,
      };
      s.byClientId.set(req.clientActionId, {
        hash: hashOf(req.envelope),
        response: clone(response),
      });
      return response;
    },

    previewAction: async (sessionId, req) => {
      const s = get(sessionId);
      checkSequence(s, req.expectedSequence);
      const result = previewEnvelope(s.state, envelopeFor(s, req), ctx);
      if (!result.ok) throw operationError(result.code);
      return result.predictedErrors;
    },

    saveNotebook: async (sessionId, req) => {
      const s = get(sessionId);
      if (req.expectedVersion !== s.notebook.version)
        throw new EngineError('notebook_version_conflict', 409, false, {
          currentVersion: s.notebook.version,
        });
      const updatedAt = new Date(now()).toISOString();
      s.notebook = { version: s.notebook.version + 1, document: clone(req.document), updatedAt };
      return { version: s.notebook.version, updatedAt };
    },

    getReport: async (sessionId) => {
      const result = reportFor(get(sessionId).state, ctx);
      if (!result.ok) throw new EngineError('report_not_available', 409, false);
      return result.report;
    },

    listExperiments: async () => [
      bundledCatalogEntry(
        ctx.definition,
        practicalCapabilities.modes(ctx.definition.experimentNumber),
      ),
    ],

    // The grounded assistant needs the server's private knowledge base; offline it is unavailable.
    askAssistant: async () => {
      throw new EngineError('assistant_unavailable', null, false);
    },
  };
};
