import type { ReactNode } from "react";

interface Props {
  readonly eyebrow?: string;
  readonly title: string;
  readonly children?: ReactNode;
  readonly actions?: ReactNode;
  readonly aside?: ReactNode;
}

/**
 * The banner at the top of a home page: dark glass with a small atom turning beside it.
 *
 * Only for the pages a person lands on (the student's home, the admin's dashboard).
 * Every other page uses the slim PageTitle, so the feature itself gets the room.
 */
export function Hero({ eyebrow, title, children, actions, aside }: Props) {
  return (
    <section className="page-banner relative overflow-hidden rounded-[2rem] text-white shadow-2xl shadow-brand-900/30">
      <div aria-hidden="true" className="hero-grid absolute inset-0" />
      {!aside && <BannerAtom />}
      <div
        className={`relative grid items-center gap-6 px-6 py-7 sm:px-9 sm:py-9 ${
          aside ? "lg:grid-cols-[1.1fr_0.9fr]" : ""
        }`}
      >
        <div className={aside ? "" : "max-w-2xl sm:pr-56"}>
          {eyebrow && (
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-brand-100 backdrop-blur">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
            {title}
          </h1>
          {children && <div className="mt-2 text-sm text-brand-100 sm:text-base">{children}</div>}
          {actions && <div className="mt-5 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {aside}
      </div>
    </section>
  );
}

/** A glass nucleus with two electrons circling it, drawn in CSS. Decoration only. */
export function BannerAtom() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 hidden w-72 sm:block [perspective:800px]"
    >
      <div className="absolute right-14 top-1/2 size-40 -translate-y-1/2">
        <div className="absolute inset-0 [transform:rotateX(68deg)_rotateY(-20deg)]">
          <div className="animate-orbit size-full rounded-full border border-brand-200/40">
            <span className="glass-ball glass-ball-pale absolute -top-2 left-1/2 size-4" />
          </div>
        </div>
        <div className="absolute inset-0 [transform:rotateX(68deg)_rotateY(44deg)]">
          <div className="animate-orbit size-full rounded-full border border-brand-200/30 [animation-direction:reverse] [animation-duration:9s]">
            <span className="glass-ball glass-ball-pale absolute -bottom-2 left-1/2 size-4" />
          </div>
        </div>
        <span className="glass-ball animate-float absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2" />
      </div>
      <span className="glass-ball animate-float absolute right-5 top-5 size-7 [animation-delay:-2s]" />
      <span className="glass-ball glass-ball-pale animate-float absolute bottom-5 right-60 size-5 [animation-delay:-4s]" />
    </div>
  );
}

/** A centred heading above a block of content. */
export function SectionTitle({ children, lead }: { children: ReactNode; lead?: string }) {
  return (
    <div className="mx-auto mb-7 max-w-2xl text-center">
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        {children}
      </h2>
      {lead && <p className="mt-2 text-slate-600">{lead}</p>}
    </div>
  );
}
