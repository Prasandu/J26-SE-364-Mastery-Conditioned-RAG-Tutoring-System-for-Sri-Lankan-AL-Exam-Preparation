import type { ReactNode } from "react";

import { BannerAtom } from "../../components/Hero";

/** Page title banner: a small label, the title, and an optional description. */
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
    // The same dark glass banner as the rest of the site (see components/Hero).
    <header className="page-banner relative overflow-hidden rounded-[2rem] text-white shadow-2xl shadow-brand-900/30">
      <div aria-hidden="true" className="hero-grid absolute inset-0" />
      <BannerAtom />
      <div className="relative px-6 py-7 sm:px-9 sm:py-9 sm:pr-64">
        <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-brand-100 backdrop-blur">
          {eyebrow}
        </span>
        <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm text-brand-100 sm:text-base">{description}</p>
        ) : null}
        {children}
      </div>
    </header>
  );
}
