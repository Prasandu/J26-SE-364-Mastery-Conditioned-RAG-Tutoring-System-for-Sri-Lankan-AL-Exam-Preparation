import { useMemo, useState, type ReactNode, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { TeachingDefinition } from '@vlab/contracts';
import { emptyPracticeJourney } from '../store/practiceJourney';
import { useSession } from '../store/StoreProvider';
import { PracticalBench } from './PracticalBench';
import {
  handbookPractical,
  teachingPractical,
  type Command,
  type Practical,
} from './practical';

const EMPTY = emptyPracticeJourney();

/** Connects a practical to the student's saved run and writing in the session store. */
function Connected<R, A>({
  practical,
  run,
  dispatch,
  more,
}: {
  practical: Practical<R, A>;
  run: R;
  dispatch: (action: A) => { accepted: boolean; error: string | null };
  more?: ReactNode;
}) {
  const { t } = useTranslation();
  const navigate = useSession((s) => s.navigate);
  const journey = useSession((s) => s.practiceJourneys[practical.key] ?? EMPTY);
  const update = useSession((s) => s.updatePracticeJourney);
  return (
    <PracticalBench
      practical={practical as Practical<R>}
      run={run}
      journey={journey}
      update={(patch) => update(practical.key, patch)}
      act={(command: Command) => {
        for (const action of practical.actions(run, command)) {
          const done = dispatch(action);
          if (!done.accepted) return done;
        }
        return { accepted: true, error: null };
      }}
      onBack={() => navigate('library')}
      backLabel={t('labs.library')}
      more={more}
    />
  );
}

export default function PracticalView() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'si' ? 'si' : 'en';
  const view = useSession((s) => s.view);
  const lab = useSession((s) => s.handbookLab);
  const teaching = useSession((s) => s.teaching);
  const actHandbook = useSession((s) => s.actHandbookLab);
  const actTeaching = useSession((s) => s.actTeaching);
  const navigate = useSession((s) => s.navigate);
  /** The practical that also has a session with every small step, a notebook and marks. */
  const detailed = useSession((s) => s.engine.definition.experimentNumber);
  const number = view === 'handbook_lab' ? lab.active : null;
  const definition = view === 'teaching_lab' ? teaching.active : null;
  const handbook = useMemo(
    () => (number === null ? null : handbookPractical(number, t, locale)),
    [number, t, locale],
  );
  const added = useMemo(
    () => (definition ? teachingPractical(definition, t, locale) : null),
    [definition, t, locale],
  );
  if (handbook && number !== null && lab.runs[number])
    return (
      <Connected
        key={handbook.key}
        practical={handbook}
        run={lab.runs[number]}
        dispatch={actHandbook}
        more={
          number === detailed ? (
            <button type="button" className="practical-start__detailed" onClick={() => navigate('overview')}>
              {t('practical.detailed')}
            </button>
          ) : undefined
        }
      />
    );
  if (added && teaching.runs[added.key])
    return (
      <Connected
        key={added.key}
        practical={added}
        run={teaching.runs[added.key]!}
        dispatch={actTeaching}
      />
    );
  return null;
}

/** The full student experience for a definition that is not in the library yet. */
export function PracticalPreview({
  definition,
  onBack,
  backLabel,
  banner,
}: {
  definition: TeachingDefinition;
  onBack: () => void;
  backLabel: string;
  banner?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'si' ? 'si' : 'en';
  const practical = useMemo(() => teachingPractical(definition, t, locale), [definition, t, locale]);
  const [run, setRun] = useState(() => practical.create());
  // Several commands in one click build on each other before the screen is drawn again.
  const latestRef = useRef(run);
  const [journey, setJourney] = useState(emptyPracticeJourney);
  return (
    <PracticalBench
      practical={practical as Practical<typeof run>}
      run={run}
      journey={journey}
      update={(patch) => setJourney((j) => ({ ...j, ...patch }))}
      act={(command) => {
        const done = practical.apply(latestRef.current, command);
        latestRef.current = done.run;
        setRun(done.run);
        return { accepted: done.accepted, error: done.error };
      }}
      onBack={onBack}
      backLabel={backLabel}
      banner={banner}
    />
  );
}
