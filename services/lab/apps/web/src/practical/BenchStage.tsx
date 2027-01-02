/** The bench picture with its view controls: 2D or 3D, zoom, close-up and detail. */
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Bench2D, type BenchViewProps } from './Bench2D';
import type { Vec3 } from './benchModel';

const Bench3D = lazy(() => import('./Bench3D'));

export function BenchStage({ near, start = '2d', children, ...shared }: BenchViewProps & { near?: Vec3 | null; start?: '2d' | '3d'; children?: ReactNode }) {
  const { t } = useTranslation();
  const [view, setView] = useState(start);
  const [zoom, setZoom] = useState(1);
  const [reset, setReset] = useState(0);
  const [close, setClose] = useState(start === '3d');
  const [detail, setDetail] = useState<'high' | 'basic'>('high');
  return (
    <div className="practical-stage">
      <div className="practical-stage__tools">
        <div role="group" aria-label={t('teaching.dimension')}>
          {(['2d', '3d'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
              {t(`teaching.${v}`)}
            </button>
          ))}
        </div>
        {view === '3d' && (
          <div role="group" aria-label={t('teaching.camera')}>
            {near && (
              <button type="button" aria-pressed={close} onClick={() => setClose((c) => !c)}>
                {t('open.close_up')}
              </button>
            )}
            <button type="button" aria-label={t('teaching.zoom_in')} onClick={() => setZoom((z) => Math.min(1.9, z + 0.15))}>
              +
            </button>
            <button type="button" aria-label={t('teaching.zoom_out')} onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))}>
              −
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setClose(false);
                setReset((r) => r + 1);
              }}
            >
              {t('teaching.reset_view')}
            </button>
            <button type="button" aria-pressed={detail === 'high'} title={t('open.detail_about')} onClick={() => setDetail((d) => (d === 'high' ? 'basic' : 'high'))}>
              {t('open.detail')}
            </button>
          </div>
        )}
      </div>
      {view === '2d' ? (
        <Bench2D {...shared} />
      ) : (
        <Suspense fallback={<p className="practical-stage__loading">{t('teaching.loading3d')}</p>}>
          <Bench3D
            {...shared}
            zoom={zoom}
            reset={reset}
            near={close && near ? near : null}
            detail={detail}
            fallback={
              <>
                <Bench2D {...shared} />
                <p className="practical-stage__loading">{t('teaching.webgl_fallback')}</p>
              </>
            }
          />
        </Suspense>
      )}
      {children}
    </div>
  );
}
