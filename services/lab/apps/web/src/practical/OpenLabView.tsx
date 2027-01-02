import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Icon } from '../components/ui/Icon';
import { useSession } from '../store/StoreProvider';
import type { ExploreState } from '../store/practiceJourney';
import { OpenBench } from './OpenBench';
import { EMPTY_PRESET } from './openPresets';

const KEY = 'open-laboratory';

/** The whole shelf and an empty vessel, with no practical to follow. */
export default function OpenLabView() {
  const { t, i18n } = useTranslation();
  const navigate = useSession((s) => s.navigate);
  const saved = useSession((s) => s.practiceJourneys[KEY]?.explore ?? null);
  const update = useSession((s) => s.updatePracticeJourney);
  const save = useCallback((explore: ExploreState) => update(KEY, { explore }), [update]);
  return (
    <div className="practical practical--explore">
      <header className="practical__header">
        <button type="button" className="button practical__back" onClick={() => navigate('library')}>
          <Icon name="arrow" size={18} /> {t('labs.library')}
        </button>
        <h1>{t('open.title')}</h1>
        <LanguageSwitcher />
      </header>
      <main id="main" tabIndex={-1} className="practical__main">
        {i18n.language === 'si' && <p className="practical__draft">{t('ui.handbook.translation_draft')}</p>}
        <p className="open-bench__intro">{t('open.intro')}</p>
        <OpenBench preset={EMPTY_PRESET} saved={saved} onSave={save} />
      </main>
    </div>
  );
}
