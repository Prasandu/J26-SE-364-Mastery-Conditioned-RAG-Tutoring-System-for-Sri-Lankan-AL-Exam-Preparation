import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '../store/StoreProvider';
import { PracticalCard } from './PracticalCard';
import { handbookPractical } from './practical';

/** Card of a practical from the first part of the handbook, by its number. */
export function HandbookCard({ number }: { number: number }) {
  const { t, i18n } = useTranslation();
  const open = useSession((s) => s.openHandbookLab);
  const locale = i18n.language === 'si' ? 'si' : 'en';
  const practical = useMemo(() => handbookPractical(number, t, locale), [number, t, locale]);
  return practical ? <PracticalCard practical={practical} onOpen={() => open(number)} /> : null;
}
