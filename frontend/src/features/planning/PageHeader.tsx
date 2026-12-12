import type { ReactNode } from "react";

/** Page title: a small label, the title, and an optional description. */
export default function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    // The same slim glass strip as the rest of the site (see components/PageTitle).
    // The space at the right-hand end is for the notification bell (see PlanningLayout).
    <header className="flex items-center gap-5 rounded-3xl border border-white/80 bg-white/75 py-4 pl-5 pr-16 shadow-glass backdrop-blur-xl sm:pl-6">
      <span aria-hidden="true" className="glass-ball hidden size-10 shrink-0 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">
          {eyebrow}
        </p>
        <h2 className="text-xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 max-w-3xl text-sm text-slate-600">{description}</p>
        ) : null}
        {children}
      </div>
    </header>
  );
}
