import {
  needsSecondColour,
  type PracticalAnswers,
  type PracticalDocument,
  type PracticalPreview as Preview,
  type PracticalQuestion,
} from '@vlab/contracts';
import { useEffect, useId, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/ui/Icon';
import { StatusMessage } from '../components/ui/StatusMessage';
import { COLOURS } from '../practical/benchModel';
import { PracticalPreview } from '../practical/PracticalView';
import { teachingPractice } from '../engine/localAdapter';
import { useSessionStore } from '../store/StoreProvider';
import type { AdminClient } from './adminClient';
import { PRACTICALS_CHANGED } from './LocalTeachingSync';
import { errorKey } from './useAdminData';

const ERRORS = new Set([
  'request_too_large',
  'document_invalid',
  'document_encrypted',
  'document_too_many_pages',
  'document_no_text',
  'extraction_timeout',
  'network_unavailable',
  'not_found',
  'knowledge_unavailable',
  'embedding_model_mismatch',
  'chunking_failed',
  'nothing_to_build',
]);
type Busy = { task: 'upload' | 'read' | 'answer' | 'add' | 'knowledge'; about: string } | null;

/**
 * PDF to practical in one screen: choose the file, choose a practical, look at it, add it.
 * Questions appear only for what the document and the AI services could not settle.
 */
export function AddPracticals({
  client,
  maxBytes,
  onOpenKnowledge,
}: {
  client: AdminClient;
  maxBytes: number;
  onOpenKnowledge: () => void;
}) {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<PracticalDocument[]>([]);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [looking, setLooking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileId = useId();
  const store = useSessionStore();
  const openPractical = (number: number) => {
    const state = store.getState();
    const definition = [...teachingPractice.bundled, ...state.teaching.authored].find(
      (d) => d.experimentNumber === number,
    );
    setPreview(null);
    if (definition) state.openTeaching(definition);
    else if (number === 4) state.navigate('library');
    else state.openHandbookLab(number);
  };
  const mb = Math.floor(maxBytes / (1024 * 1024));

  useEffect(() => {
    let active = true;
    client.practicalDocuments?.().then(
      (found) => active && setDocuments(found),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [client]);

  const run = async (task: NonNullable<Busy>, work: () => Promise<void>) => {
    setBusy(task);
    setError(null);
    setMessage(null);
    try {
      await work();
    } catch (reason) {
      const key = errorKey(reason, ERRORS);
      setError(
        key === 'admin.error.generic' && task.task === 'read'
          ? t('admin.add.cannot_read')
          : t(key, { mb }),
      );
    } finally {
      setBusy(null);
    }
  };
  const keep = (document: PracticalDocument) =>
    setDocuments((all) => [document, ...all.filter((d) => d.id !== document.id)]);

  const upload = (file: File | undefined) => {
    if (!file || busy) return;
    if (file.size > maxBytes) return setError(t('admin.error.request_too_large', { mb }));
    void run({ task: 'upload', about: file.name }, async () => {
      keep(await client.uploadPracticals!(file));
    });
  };
  const read = (document: PracticalDocument, index: number) =>
    run({ task: 'read', about: document.practicals[index]!.title }, async () => {
      const made = await client.readPractical!(document.id, index, null);
      setPreview(made);
      setLooking(made.questions.length === 0);
    });
  const answer = (answers: PracticalAnswers) =>
    run({ task: 'answer', about: preview!.definition.title.en }, async () => {
      const made = await client.readPractical!(preview!.documentId, preview!.index, answers);
      setPreview(made);
      setLooking(made.questions.length === 0);
    });
  const add = () =>
    run({ task: 'add', about: preview!.definition.title.en }, async () => {
      const added = await client.addPractical!(preview!.documentId, preview!.index);
      const number = added.definition.experimentNumber;
      setDocuments((all) =>
        all.map((d) =>
          d.id === preview!.documentId
            ? {
                ...d,
                practicals: d.practicals.map((p) =>
                  p.index === preview!.index ? { ...p, libraryNumber: number } : p,
                ),
              }
            : d,
        ),
      );
      setPreview(null);
      setMessage(t('admin.add.added', { number, title: added.definition.title.en }));
      window.dispatchEvent(new Event(PRACTICALS_CHANGED));
    });
  const teach = (document: PracticalDocument) =>
    run({ task: 'knowledge', about: document.name }, async () => {
      const build = await client.addKnowledgeDocument!(document.id);
      setMessage(
        t(build.status === 'active' ? 'admin.add.knowledge_done' : 'admin.add.knowledge_staged', {
          count: build.newChunks,
        }),
      );
    });

  if (preview && looking)
    return (
      <div className="practical-overlay">
        <PracticalPreview
          definition={preview.definition}
          onBack={() => setPreview(null)}
          backLabel={t('admin.add.back')}
          banner={
            <div className="practical-banner" role="region" aria-label={t('admin.add.preview')}>
              <p>
                <strong>{t('admin.add.preview')}</strong>{' '}
                {t('admin.add.preview_help', { number: preview.definition.experimentNumber })}{' '}
                {preview.sinhala !== 'translated' && t('admin.add.sinhala_missing')}
              </p>
              {preview.sameAs && (
                <p className="practical-banner__same">{t('admin.add.same', { ...preview.sameAs })}</p>
              )}
              <Checks checks={preview.checks} />
              <details>
                <summary>{t('admin.add.evidence')}</summary>
                <ul>
                  {preview.evidence.map((e, i) => (
                    <li key={i}>
                      {e.about}{' '}
                      {e.basis === 'reference' && <q>{e.quote}</q>}{' '}
                      <small>
                        {e.basis === 'document'
                          ? t('admin.add.basis.document', { page: e.page })
                          : t(`admin.add.basis.${e.basis}`)}
                      </small>
                    </li>
                  ))}
                </ul>
              </details>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              {preview.sameAs && (
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => openPractical(preview.sameAs!.number)}
                >
                  {t('admin.add.open', { number: preview.sameAs.number })}
                </button>
              )}
              <button
                type="button"
                className={preview.sameAs ? 'button' : 'button button--primary'}
                disabled={busy !== null}
                onClick={() => void add()}
              >
                <Icon name="check" size={18} />{' '}
                {t(preview.sameAs ? 'admin.add.add_anyway' : 'admin.add.add')}
              </button>
            </div>
          }
        />
      </div>
    );

  return (
    <section className="section add-practicals" aria-labelledby="add-title">
      <h2 id="add-title">{t('admin.add.title')}</h2>
      <p className="hint-text">{t('admin.add.lead')}</p>
      {error && <StatusMessage tone="error" title={error} />}
      {message && <StatusMessage tone="success" title={message} />}
      {busy && (
        <div className="add-practicals__busy" role="status">
          <span className="add-practicals__spinner" aria-hidden="true" />
          <div>
            <strong>{t(`admin.add.busy.${busy.task}`)}</strong>
            <p>{busy.about}</p>
            {busy.task === 'read' && <p className="hint-text">{t('admin.add.busy_read_help')}</p>}
          </div>
        </div>
      )}
      {preview ? (
        <Questions
          key={preview.questions.map((q) => q.id).join()}
          preview={preview}
          busy={busy !== null}
          onSend={(answers) => void answer(answers)}
          onCancel={() => setPreview(null)}
          onOpen={openPractical}
        />
      ) : (
        <>
          <label
            htmlFor={fileId}
            className={dragging ? 'dropzone dropzone--active' : 'dropzone'}
            onDragOver={(e: DragEvent) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e: DragEvent) => {
              e.preventDefault();
              setDragging(false);
              upload(e.dataTransfer.files[0]);
            }}
          >
            <Icon name="layers" size={28} />
            <span className="dropzone__title">{t('admin.import.drop')}</span>
            <span className="hint-text">{t('admin.add.file_help', { mb })}</span>
          </label>
          <input
            id={fileId}
            className="visually-hidden"
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy !== null}
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          {documents.map((document) => (
            <article key={document.id} className="card add-practicals__document">
              <header>
                <div>
                  <h3>{document.name}</h3>
                  <p className="hint-text">
                    {t('admin.add.found', {
                      count: document.practicals.length,
                      pages: document.pageCount,
                    })}{' '}
                    {document.readers.length
                      ? t('admin.add.readers', { names: document.readers.map(named).join(', ') })
                      : t('admin.add.no_readers')}
                  </p>
                </div>
                <div className="button-row">
                  <button
                    type="button"
                    className="button"
                    disabled={busy !== null}
                    onClick={() => void teach(document)}
                  >
                    <Icon name="chat" size={18} /> {t('admin.add.knowledge')}
                  </button>
                  <button type="button" className="link-button" onClick={onOpenKnowledge}>
                    {t('admin.add.knowledge_versions')}
                  </button>
                </div>
              </header>
              <ol>
                {document.practicals.map((p) => (
                  <li key={p.index}>
                    <div>
                      <strong>{p.title}</strong>
                      <span className="hint-text">
                        {t('admin.add.pages', { first: p.pages[0], last: p.pages[1] })}
                      </span>
                    </div>
                    {p.libraryNumber !== null && (
                      <>
                        <span className="badge badge--ok">
                          {t('admin.add.in_library', { number: p.libraryNumber })}
                        </span>
                        <button
                          type="button"
                          className="button button--primary"
                          onClick={() => openPractical(p.libraryNumber!)}
                        >
                          {t('admin.add.open', { number: p.libraryNumber })}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className={p.libraryNumber === null ? 'button button--primary' : 'button'}
                      disabled={busy !== null}
                      onClick={() => void read(document, p.index)}
                      aria-label={`${t('admin.add.preview_button')}: ${p.title}`}
                    >
                      {t('admin.add.preview_button')}
                    </button>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </>
      )}
    </section>
  );
}

const named = (reader: string) => reader.charAt(0).toUpperCase() + reader.slice(1);

/** What was checked before the practical may be added: passed, corrected and worth knowing. */
function Checks({ checks }: { checks: Preview['checks'] }) {
  const { t } = useTranslation();
  const count = (status: string) => checks.filter((c) => c.status === status).length;
  return (
    <details className="practical-checks">
      <summary>
        {t('admin.add.checks', { passed: count('ok'), fixed: count('fixed'), notes: count('note') })}
      </summary>
      <ul>
        {checks.map((c, i) => (
          <li key={i} data-status={c.status}>
            <Icon name={c.status === 'note' ? 'alert' : 'check'} size={16} />
            <span>
              <strong>{t(`admin.add.check.${c.code}`)}</strong> {c.detail}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Questions({
  preview,
  busy,
  onSend,
  onCancel,
  onOpen,
}: {
  preview: Preview;
  busy: boolean;
  onSend: (answers: PracticalAnswers) => void;
  onCancel: () => void;
  onOpen: (number: number) => void;
}) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<PracticalAnswers>(() =>
    Object.fromEntries(
      preview.questions.map((q) => [q.id, Object.fromEntries(q.fields.map((f) => [f.name, f.value]))]),
    ),
  );
  const ready = preview.questions.every((q) => {
    const a = answers[q.id]!;
    if (a.keep === 'no') return true;
    return q.fields.every((f) => (f.name === 'text' ? a.text?.trim() : f.name === 'solid' || a[f.name]));
  });
  return (
    <form
      className="add-practicals__questions"
      onSubmit={(e) => {
        e.preventDefault();
        onSend(answers);
      }}
    >
      <h3>{t('admin.add.questions_title', { count: preview.questions.length })}</h3>
      <p className="hint-text">{t('admin.add.questions_help')}</p>
      {preview.sameAs && (
        <div className="practical-banner">
          <p>{t('admin.add.same', { ...preview.sameAs })}</p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => onOpen(preview.sameAs!.number)}
          >
            {t('admin.add.open', { number: preview.sameAs.number })}
          </button>
        </div>
      )}
      <Checks checks={preview.checks} />
      {preview.questions.map((q) => (
        <Question
          key={q.id}
          question={q}
          answer={answers[q.id]!}
          onChange={(name, value) =>
            setAnswers((all) => ({ ...all, [q.id]: { ...all[q.id], [name]: value } }))
          }
        />
      ))}
      <div className="button-row">
        <button type="submit" className="button button--primary" disabled={busy || !ready}>
          {t('admin.add.see_preview')}
        </button>
        <button type="button" className="button" disabled={busy} onClick={onCancel}>
          {t('admin.add.back')}
        </button>
      </div>
    </form>
  );
}

function Question({
  question,
  answer,
  onChange,
}: {
  question: PracticalQuestion;
  answer: Record<string, string>;
  onChange: (name: string, value: string) => void;
}) {
  const { t } = useTranslation();
  const label = (name: string, option: string) =>
    name === 'colour' || name === 'solid'
      ? t(`teaching.colour.${option}`)
      : name === 'visual'
        ? t(`teaching.visual.${option}`)
        : name === 'kind' || name === 'target'
          ? t(`teaching.instrument.${option}`)
          : name === 'keep'
          ? t(`admin.add.keep.${option}`)
          : option;
  return (
    <fieldset className="card">
      <legend>
        {question.about ? `${question.about}: ` : ''}
        {t(`admin.add.question.${question.kind}`)}
      </legend>
      {question.reason && (
        <p className="add-practicals__reason">
          {t(`admin.add.reason.${question.reason.code}`)} {question.reason.detail}
        </p>
      )}
      <div className="practical-fields">
        {question.fields
          .filter((f) => f.name !== 'solid' || needsSecondColour(answer.visual ?? ''))
          .map((f) => (
            <label key={f.name} className={f.options ? undefined : 'add-practicals__wide'}>
              <span>{t(`admin.add.field.${f.name}`)}</span>
              {f.options ? (
                <span className="add-practicals__choice">
                  {(f.name === 'colour' || f.name === 'solid') && (
                    <i
                      aria-hidden="true"
                      style={{
                        background: COLOURS[answer[f.name] as keyof typeof COLOURS] ?? '#fff',
                      }}
                    />
                  )}
                  <select
                    value={answer[f.name]}
                    onChange={(e) => onChange(f.name, e.target.value)}
                  >
                    {!f.options.includes(f.value) && <option value="">{t('admin.add.choose')}</option>}
                    {f.options.map((o) => (
                      <option key={o} value={o}>
                        {label(f.name, o)}
                      </option>
                    ))}
                  </select>
                </span>
              ) : (
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={answer[f.name]}
                  disabled={answer.keep === 'no'}
                  onChange={(e) => onChange(f.name, e.target.value)}
                />
              )}
            </label>
          ))}
      </div>
    </fieldset>
  );
}
