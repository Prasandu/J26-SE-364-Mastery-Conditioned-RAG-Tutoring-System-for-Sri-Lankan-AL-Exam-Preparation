import { useEffect, useState } from "react";

import type { Topic } from "@/api/types";
import { buttonClass } from "@/components/buttonStyle";
import { matchingUnits, partsOf } from "@/lib/topicSearch";

interface Props {
  readonly topics: Topic[];
  readonly chosen: Set<string>;
  readonly onToggle: (codes: string[], on: boolean) => void;
}

/**
 * Pick broad topics first, then optionally choose specific parts in a small dialog.
 * What is chosen stays on show as chips, so it is never lost down a long list.
 */
export function TopicWizard({ topics, chosen, onToggle }: Props) {
  const [openUnit, setOpenUnit] = useState<Topic | null>(null);
  const [typed, setTyped] = useState("");
  const units = matchingUnits(topics, typed);

  function selectUnit(unit: Topic, on: boolean) {
    const parts = partsOf(unit, topics);
    if (on) {
      onToggle([unit.code], true);
      if (parts.length > 0) {
        setOpenUnit(unit);
      }
      return;
    }
    // Its parts go with it: left behind, they would still be asked for, unseen.
    onToggle([unit.code, ...parts.map((part) => part.code)], false);
    if (openUnit?.id === unit.id) {
      setOpenUnit(null);
    }
  }

  return (
    <>
      <ChosenTopics topics={topics} chosen={chosen} onToggle={onToggle} onRemoveUnit={selectUnit} />

      <input
        type="search"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        placeholder="Search topics, e.g. equilibrium"
        aria-label="Search topics"
        className="field mb-3 w-full px-4 py-2.5 text-sm"
      />

      {units.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
          No topic matches &quot;{typed.trim()}&quot;.
        </p>
      ) : (
        <ul className="max-h-80 space-y-0.5 overflow-y-auto rounded-xl border border-slate-100 p-1.5">
          {units.map(({ unit, matched }) => {
            const parts = partsOf(unit, topics);
            const picked = parts.filter((part) => chosen.has(part.code)).length;
            return (
              <li
                key={unit.id}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  id={`unit-${unit.id}`}
                  checked={chosen.has(unit.code)}
                  onChange={(event) => selectUnit(unit, event.target.checked)}
                  className="size-4 shrink-0 accent-brand-600"
                />
                <label htmlFor={`unit-${unit.id}`} className="flex-1 cursor-pointer text-sm">
                  <span className="font-mono text-xs text-slate-400">{unit.code}</span> {unit.name}
                  {matched.length > 0 && (
                    <span className="block text-xs text-slate-500">
                      Includes {matched.map((part) => part.name).join(", ")}
                    </span>
                  )}
                </label>
                {chosen.has(unit.code) && parts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOpenUnit(unit)}
                    className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700 hover:bg-brand-100"
                  >
                    {picked > 0 ? `${picked} selected` : "Choose specific parts"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {openUnit && (
        <SubtopicPopup
          unit={openUnit}
          levels={partsOf(openUnit, topics)}
          chosen={chosen}
          onToggle={onToggle}
          onClose={() => setOpenUnit(null)}
        />
      )}
    </>
  );
}

/** What is chosen so far, each with a button to take it off again. */
function ChosenTopics({
  topics,
  chosen,
  onToggle,
  onRemoveUnit,
}: Props & { readonly onRemoveUnit: (unit: Topic, on: boolean) => void }) {
  const picked = topics.filter((topic) => chosen.has(topic.code));
  if (picked.length === 0) {
    return null;
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5">
      {picked.map((topic) => (
        <span
          key={topic.id}
          className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200"
        >
          {topic.name}
          <button
            type="button"
            aria-label={`Remove ${topic.name}`}
            onClick={() =>
              topic.parent_id === null
                ? onRemoveUnit(topic, false)
                : onToggle([topic.code], false)
            }
            className="grid size-5 place-items-center rounded-full text-brand-600 hover:bg-brand-200"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() => onToggle([...chosen], false)}
        className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
      >
        Clear all
      </button>
    </div>
  );
}

function SubtopicPopup({
  unit,
  levels,
  chosen,
  onToggle,
  onClose,
}: {
  unit: Topic;
  levels: Topic[];
  chosen: Set<string>;
  onToggle: (codes: string[], on: boolean) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Narrow down ${unit.name}`}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Optional focus</p>
            <p className="text-sm font-medium text-slate-800">Choose parts of {unit.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-full px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <div className="flex max-h-72 flex-wrap gap-1.5 overflow-y-auto">
          {levels.map((level) => {
            const picked = chosen.has(level.code);
            return (
              <button
                key={level.id}
                type="button"
                onClick={() => onToggle([level.code], !picked)}
                aria-pressed={picked}
                className={`rounded-full border px-2.5 py-1 text-xs transition ${
                  picked
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {level.name}
              </button>
            );
          })}
        </div>

        <button type="button" onClick={onClose} className={`mt-4 w-full ${buttonClass()}`}>
          Done
        </button>
      </div>
    </div>
  );
}
