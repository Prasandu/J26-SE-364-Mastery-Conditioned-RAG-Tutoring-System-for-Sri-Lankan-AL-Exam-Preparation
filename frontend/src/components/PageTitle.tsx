import type { ReactNode } from "react";

interface Props {
  readonly eyebrow?: string;
  readonly title: string;
  readonly children?: ReactNode;
  readonly actions?: ReactNode;
}

/**
 * The title at the top of an inner page: one slim glass strip with a small label,
 * the title, a line about the page, and any buttons at the right-hand end.
 *
 * The big dark banner (see Hero) is kept for the home pages. A page reached from
 * the menu only needs to say where you are, then get out of the way.
 */
export function PageTitle({ eyebrow, title, children, actions }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl border border-white/80 bg-white/75 px-5 py-4 shadow-glass backdrop-blur-xl sm:px-6">
      <span aria-hidden="true" className="glass-ball hidden size-10 shrink-0 sm:block" />
      <div className="min-w-0 flex-1 basis-64">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">
            {eyebrow}
          </p>
        )}
        <h1 className="text-xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        {children && <div className="mt-1 max-w-3xl text-sm text-slate-600">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
