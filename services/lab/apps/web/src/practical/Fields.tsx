import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/ui/Icon';
import type { Field } from './practical';

/** Choices for a trial, changed straight away. */
export function Choices({
  fields,
  disabled,
  onSet,
}: {
  fields: readonly Field[];
  disabled: boolean;
  onSet: (id: string, value: string | number) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="practical-fields">
      {fields.map((field) => (
        <label key={field.id} htmlFor={`${id}-${field.id}`}>
          <span>
            {field.label}
            {field.unit && ` (${field.unit})`}
          </span>
          {field.options ? (
            <select
              id={`${id}-${field.id}`}
              disabled={disabled}
              value={field.value === null ? '' : String(field.value)}
              onChange={(e) => onSet(field.id, e.target.value)}
            >
              {field.value === null && (
                <option value="" disabled>
                  {t('practical.choose')}
                </option>
              )}
              {field.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <NumberBox id={`${id}-${field.id}`} field={field} disabled={disabled} onSet={onSet} />
          )}
        </label>
      ))}
    </div>
  );
}

function NumberBox({
  id,
  field,
  disabled,
  onSet,
}: {
  id: string;
  field: Field;
  disabled: boolean;
  onSet: (id: string, value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const keep = () => {
    if (draft?.trim() && Number.isFinite(Number(draft))) onSet(field.id, Number(draft));
    setDraft(null);
  };
  return (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      step="any"
      min={field.min}
      max={field.max}
      disabled={disabled}
      value={draft ?? (field.value === null ? '' : String(field.value))}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={keep}
      onKeyDown={(e) => e.key === 'Enter' && keep()}
    />
  );
}

/** Readings for the current step, with a one-tap way to take them from the instrument. */
export function Readings({
  fields,
  onSet,
  helped,
}: {
  fields: readonly Field[];
  onSet: (id: string, value: string | number) => void;
  /** Offers help with a decision; working alone, the student gets none. */
  helped: boolean;
}) {
  const { t } = useTranslation();
  if (!fields.length) return null;
  if (fields.some((f) => f.help !== undefined))
    return <Decisions key={fields.map((f) => f.id).join()} fields={fields} onSet={onSet} helped={helped} />;
  const shown = fields.filter((f) => f.simulated !== null);
  return (
    <section className="practical-readings" aria-label={t('practical.readings')}>
      <Choices fields={fields} disabled={false} onSet={onSet} />
      {shown.length > 0 && (
        <button
          type="button"
          className="button"
          onClick={() => shown.forEach((f) => onSet(f.id, f.simulated!))}
        >
          <Icon name="search" size={16} /> {t('practical.read_instrument')}
        </button>
      )}
      <p className="hint-text">{t('practical.simulated_hint')}</p>
    </section>
  );
}

/** What the student has to decide at this step. Any choice can be carried out. */
function Decisions({
  fields,
  onSet,
  helped,
}: {
  fields: readonly Field[];
  onSet: (id: string, value: string | number) => void;
  helped: boolean;
}) {
  const { t } = useTranslation();
  return (
    <section className="practical-readings" aria-label={t('practical.your_choice')}>
      <Choices fields={fields} disabled={false} onSet={onSet} />
      {helped && (
        <details className="practical-help">
          <summary>{t('practical.need_help')}</summary>
          {fields.map((f) => (
            <p key={f.id}>{f.help}</p>
          ))}
          <button
            type="button"
            className="button"
            onClick={() => fields.forEach((f) => f.simulated !== null && onSet(f.id, f.simulated))}
          >
            {t('practical.use_answer')}
          </button>
        </details>
      )}
    </section>
  );
}
