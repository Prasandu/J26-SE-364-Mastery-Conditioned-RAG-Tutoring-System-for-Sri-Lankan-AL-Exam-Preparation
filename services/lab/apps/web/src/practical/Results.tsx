import { useTranslation } from 'react-i18next';
import type { Moment, ResultBlock, ResultRow, TrialRecord } from './practical';

const Rows = ({ rows }: { rows: readonly ResultRow[] }) => (
  <dl className="practical-facts">
    {rows.map((row) => (
      <div key={row.label}>
        <dt>
          {row.label}
          {row.working && <small>{row.working}</small>}
        </dt>
        <dd>{row.value}</dd>
      </div>
    ))}
  </dl>
);

/** Measured series as a table and a log–log graph with the fitted line. */
function Kinetics({ data }: { data: NonNullable<ResultBlock['kinetics']> }) {
  const { t, i18n } = useTranslation();
  const show = (v: number) =>
    new Intl.NumberFormat(i18n.language, { maximumSignificantDigits: 4 }).format(v);
  const xs = data.points.map((p) => p.logConcentration);
  const ys = data.points.map((p) => p.logRate);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // One scale for a nearly flat series too, so "no effect" looks like no effect.
  const height = Math.max(y1 - y0, (x1 - x0) * 0.5, 1e-9);
  const middle = (y0 + y1) / 2;
  const X = (v: number) => 74 + ((v - x0) / (x1 - x0 || 1)) * 470;
  const Y = (v: number) => 145 - ((v - middle) / height) * 200;
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const line = (x: number) => my + data.order * (x - mx);
  return (
    <section className="practical-kinetics">
      <div className="table-scroll" role="region" aria-label={t('teaching.times_table')} tabIndex={0}>
        <table>
          <caption>{t('teaching.times_table')}</caption>
          <thead>
            <tr>
              <th scope="col">{data.heading} (mol dm⁻³)</th>
              <th scope="col">{t('teaching.time')} (s)</th>
              <th scope="col">1/t (s⁻¹)</th>
            </tr>
          </thead>
          <tbody>
            {data.points.map((p) => (
              <tr key={p.concentration}>
                <td>{show(p.concentration)}</td>
                <td>{show(p.time)}</td>
                <td>{show(p.inverseTime)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <svg viewBox="0 0 590 320" role="img" aria-label={t('teaching.chart')}>
        <path d="M60 20V265H570" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d={`M${X(x0)} ${Y(line(x0))}L${X(x1)} ${Y(line(x1))}`} stroke="#018abe" strokeWidth="3" fill="none" />
        {data.points.map((p) => (
          <circle key={p.concentration} cx={X(p.logConcentration)} cy={Y(p.logRate)} r="6.5" fill="#02457a" stroke="#fff" strokeWidth="2">
            <title>{`${show(p.concentration)} mol dm⁻³ · ${show(p.time)} s`}</title>
          </circle>
        ))}
        <text x="315" y="300" textAnchor="middle" fontSize="15" fill="currentColor">{t('teaching.log_concentration')}</text>
        <text transform="rotate(-90 26 145)" x="26" y="145" textAnchor="middle" fontSize="15" fill="currentColor">{t('teaching.log_proxy')}</text>
      </svg>
      <p>
        <strong>
          {t('teaching.estimated_order')}: {data.order.toFixed(2)}
        </strong>
        {data.rSquared !== null && <> · R² {data.rSquared.toFixed(3)}</>}
      </p>
      <p className="hint-text">{t('teaching.proxy_note')}</p>
    </section>
  );
}

export function ResultView({ result }: { result: ResultBlock }) {
  const { t } = useTranslation();
  return (
    <div className="practical-result">
      {result.observation && (
        <p className="practical-result__observation">
          <strong>{t('practical.observation')}</strong> {result.observation}
        </p>
      )}
      {result.mistakes && (
        <div className="practical-mistakes" data-mistakes={result.mistakes.length}>
          <strong>
            {t(result.mistakes.length ? 'practical.to_improve' : 'practical.to_improve_none')}
          </strong>
          {result.mistakes.length > 0 && (
            <ul>
              {result.mistakes.map((m) => (
                <li key={m.text}>
                  {m.text} <span>{m.why}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {result.rows.length > 0 && <Rows rows={result.rows} />}
      {result.kinetics && <Kinetics data={result.kinetics} />}
      {result.equation && <p className="practical-equation">{result.equation}</p>}
    </div>
  );
}

export const TrialView = ({ trial }: { trial: TrialRecord }) => (
  <section className="practical-trial">
    <h3>{trial.title}</h3>
    {trial.inputs.length > 0 && <Rows rows={trial.inputs} />}
    <ResultView result={trial.result} />
  </section>
);

/** Recorded trials, newest first, and the trial in progress when it has a result. */
export function ResultsPanel({ moment }: { moment: Moment }) {
  const { t } = useTranslation();
  if (!moment.trials.length && !moment.result)
    return <p className="practical-empty">{t('practical.no_results')}</p>;
  return (
    <>
      {moment.result && !moment.recorded && <ResultView result={moment.result} />}
      {[...moment.trials].reverse().map((trial) => (
        <TrialView key={trial.title} trial={trial} />
      ))}
    </>
  );
}
