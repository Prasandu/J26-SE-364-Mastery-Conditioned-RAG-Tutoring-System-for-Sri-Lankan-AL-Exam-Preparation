import type { PaperSummary } from "@/api/types";
import type { PaperGroup, PaperSort } from "@/lib/paperList";
import { GROUPS, inGroup, SORTS } from "@/lib/paperList";

interface Props {
  readonly papers: PaperSummary[];
  readonly group: PaperGroup;
  readonly typed: string;
  readonly sort: PaperSort;
  readonly onGroup: (group: PaperGroup) => void;
  readonly onType: (typed: string) => void;
  readonly onSort: (sort: PaperSort) => void;
}

/** The tabs, search box and order above the paper cards. */
export function PaperFilters({ papers, group, typed, sort, onGroup, onType, onSort }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-white/80 bg-white/75 p-3 shadow-glass backdrop-blur-xl">
      <fieldset className="flex flex-wrap gap-1">
        <legend className="sr-only">Kind of paper</legend>
        {GROUPS.map(({ key, label }) => {
          const count = inGroup(papers, key).length;
          const active = key === group;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onGroup(key)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand-600 text-white shadow-md shadow-brand-600/30"
                  : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
              }`}
            >
              {label}{" "}
              <span className={`tabular-nums ${active ? "text-white/80" : "text-slate-400"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </fieldset>

      <div className="flex flex-1 flex-wrap gap-2 sm:justify-end">
        <input
          type="search"
          value={typed}
          onChange={(event) => onType(event.target.value)}
          placeholder="Search title or year"
          aria-label="Search papers"
          className="field min-w-40 flex-1 px-4 py-2 text-sm sm:max-w-64"
        />
        <select
          value={sort}
          onChange={(event) => onSort(event.target.value as PaperSort)}
          aria-label="Sort papers"
          className="field w-auto px-3 py-2 text-sm"
        >
          {SORTS.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
