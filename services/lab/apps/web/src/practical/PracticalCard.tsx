import { memo, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/ui/Icon';
import { emptyPracticeJourney } from '../store/practiceJourney';
import { useSession } from '../store/StoreProvider';
import { halfWidth, heightOf, sceneAfter, type BenchItem } from './benchModel';
import { BenchPaints, Instrument2D, U } from './Instrument2D';
import type { Practical } from './practical';

const EMPTY = emptyPracticeJourney();

/** The practical's own main vessel and first tools, drawn with the laboratory's instruments. */
const Picture = memo(function Picture({ items }: { items: readonly BenchItem[] }) {
  const gap = 30;
  const widths = items.map((i) => halfWidth(i.kind) * 2 * U + gap);
  const total = widths.reduce((a, b) => a + b, 0);
  const tall = Math.max(...items.map((i) => heightOf(i.kind))) * U;
  const scale = Math.min(1, 168 / tall, 330 / total);
  return (
    <svg viewBox="0 0 360 200" aria-hidden="true" focusable="false">
      <path d="M0 158H360V200H0Z" fill="#c9d8e0" />
      <path d="M0 158H360" stroke="#f4f9fb" strokeWidth="3" />
      <g transform={`translate(180 184) scale(${scale})`}>
        {items.map((item, i) => {
          const x = widths.slice(0, i).reduce((a, b) => a + b, 0) + widths[i]! / 2 - total / 2;
          return (
            <g key={item.id} transform={`translate(${x} 0)`}>
              <ellipse rx={halfWidth(item.kind) * U + 10} ry="10" fill="url(#pb-shadow)" />
              <Instrument2D item={item} />
            </g>
          );
        })}
      </g>
    </svg>
  );
});

export const CardPaints = () => (
  <svg width="0" height="0" className="lab2d-defs" aria-hidden="true" focusable="false">
    <BenchPaints />
  </svg>
);

const SKIP = new Set(['retort_stand', 'tripod', 'delivery_tube', 'marked_paper']);

/** One library card for every practical that runs on the shared bench. */
export function PracticalCard<R, A>({
  practical,
  onOpen,
  footer,
}: {
  practical: Practical<R, A>;
  onOpen: () => void;
  footer?: ReactNode;
}) {
  const { t } = useTranslation();
  const journey = useSession((s) => s.practiceJourneys[practical.key] ?? EMPTY);
  const items = useMemo(() => {
    const bench = practical.moment(practical.create()).bench;
    const scene = sceneAfter(bench, bench.steps.length).items.filter((i) => !i.decor && !i.path);
    const main = scene.find((i) => i.id === bench.mainId);
    const tools = bench.steps
      .map((s) => scene.find((i) => i.id === s.toolId))
      .filter((i): i is BenchItem => Boolean(i) && i !== main && !SKIP.has(i!.kind));
    const chosen = [...new Set([tools[0], main, tools.find((i) => i !== tools[0])])].filter(
      (i): i is BenchItem => Boolean(i),
    );
    // Still picture: upright, and without the parts that would keep animating.
    return chosen.map((i) => ({
      ...i,
      tilt: 0,
      contents: { ...i.contents, bubbles: false, flame: null },
    }));
  }, [practical]);
  return (
    <LibraryCard
      number={practical.number}
      title={practical.title}
      unit={practical.unit}
      picture={<Picture items={items} />}
      begun={journey.stage !== 'start'}
      footer={footer}
      onOpen={onOpen}
      openLabel={t('practical.open_named', { number: practical.number })}
    />
  );
}

/** The card frame. */
function LibraryCard({
  number,
  title,
  unit,
  picture,
  begun = false,
  footer,
  onOpen,
  openLabel,
}: {
  number: number;
  title: string;
  unit: string;
  picture: ReactNode;
  begun?: boolean;
  footer?: ReactNode;
  onOpen: () => void;
  openLabel: string;
}) {
  const { t } = useTranslation();
  return (
    <article className="card practical-card" aria-label={title}>
      <div className="practical-card__picture">
        {picture}
        <span className="practical-card__number">{number}</span>
        {begun && <span className="badge badge--ok">{t('practical.in_progress')}</span>}
      </div>
      <div className="practical-card__body">
        <p className="practical-card__unit">{unit}</p>
        <h2>{title}</h2>
        <ul className="chip-list" aria-label={t('ui.card.modes')}>
          {(['automatic', 'guided', 'manual'] as const).map((mode) => (
            <li key={mode} className="chip">
              {t(`practical.mode.${mode}`)}
            </li>
          ))}
        </ul>
        {footer}
        <button
          type="button"
          className="button button--primary"
          onClick={onOpen}
          aria-label={openLabel}
        >
          {t('practical.open')} <Icon name="arrow" size={16} />
        </button>
      </div>
    </article>
  );
}
