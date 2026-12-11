import { useEffect, useId, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import type { NavEntry, NavGroup } from "@/lib/nav";
import { isGroup, isUnder } from "@/lib/nav";

const PILL =
  "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 lg:px-3.5 lg:text-sm";
const PILL_ACTIVE = "bg-brand-600 text-white shadow-md shadow-brand-600/25";
const PILL_IDLE = "text-slate-600 hover:bg-slate-100 hover:text-slate-900";

/** The links across the top bar on a wide screen. A group opens as a small menu. */
export function DesktopNav({ entries }: { readonly entries: NavEntry[] }) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (openGroup === null) {
      return undefined;
    }

    function onPointerDown(event: PointerEvent) {
      if (!listRef.current?.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    }

    // Escape closes the menu and puts focus back on the button that opened it.
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        listRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
        setOpenGroup(null);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openGroup]);

  return (
    <ul ref={listRef} className="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex">
      {entries.map((entry) =>
        isGroup(entry) ? (
          <GroupMenu
            key={entry.label}
            group={entry}
            open={openGroup === entry.label}
            onToggle={() => setOpenGroup(openGroup === entry.label ? null : entry.label)}
            onClose={() => setOpenGroup(null)}
          />
        ) : (
          <li key={entry.to} className="shrink-0">
            <NavLink
              to={entry.to}
              className={({ isActive }) => `${PILL} ${isActive ? PILL_ACTIVE : PILL_IDLE}`}
            >
              {entry.label}
            </NavLink>
          </li>
        ),
      )}
    </ul>
  );
}

interface GroupMenuProps {
  readonly group: NavGroup;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly onClose: () => void;
}

function GroupMenu({ group, open, onToggle, onClose }: GroupMenuProps) {
  const { pathname } = useLocation();
  const menuId = useId();
  const active = group.items.some((item) => isUnder(pathname, item.to));

  return (
    <li
      className="relative shrink-0"
      onBlur={(event) => {
        // Tabbing out of the menu closes it; moving between its own links does not.
        if (open && !event.currentTarget.contains(event.relatedTarget)) {
          onClose();
        }
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={onToggle}
        className={`${PILL} ${active ? PILL_ACTIVE : PILL_IDLE}`}
      >
        {group.label}
        <svg viewBox="0 0 20 20" className="size-3.5" fill="none" aria-hidden="true">
          <path
            d={open ? "M5 12.5l5-5 5 5" : "M5 7.5l5 5 5-5"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          id={menuId}
          className="absolute left-0 top-full z-40 mt-3 min-w-44 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-brand-900/10"
        >
          {group.items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `block rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition ${
                    isActive ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-slate-100"
                  }`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const ROW = "flex items-center rounded-xl px-4 py-2.5 text-sm font-medium transition";

function rowClass({ isActive }: { isActive: boolean }): string {
  return `${ROW} ${isActive ? "bg-brand-600 text-white" : "text-slate-700 hover:bg-slate-100"}`;
}

interface MobileNavProps {
  readonly entries: NavEntry[];
  readonly onNavigate: () => void;
}

/** The same links on a phone: one list, with each group under its own small heading. */
export function MobileNav({ entries, onNavigate }: MobileNavProps) {
  return (
    <ul className="flex flex-col gap-1">
      <li>
        <NavLink to="/" end onClick={onNavigate} className={rowClass}>
          Home
        </NavLink>
      </li>
      {entries.map((entry) =>
        isGroup(entry) ? (
          <li key={entry.label}>
            <p className="px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {entry.label}
            </p>
            <ul className="flex flex-col gap-1">
              {entry.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} onClick={onNavigate} className={rowClass}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </li>
        ) : (
          <li key={entry.to}>
            <NavLink to={entry.to} onClick={onNavigate} className={rowClass}>
              {entry.label}
            </NavLink>
          </li>
        ),
      )}
    </ul>
  );
}
