import type { ReactNode } from "react";
import { lazy, Suspense, useState } from "react";

import { GlassOrb } from "@/components/GlassOrb";
import { canDraw3d } from "@/components/scene3d/support";

// three.js is large, so it arrives after the form, and only where it can run.
const HeroScene = lazy(() => import("@/components/scene3d/HeroScene"));

const PROMISES = [
  "Virtual lab, papers, study plan and tutor",
  "Every mark explained, point by point",
  "English and Sinhala",
];

function StillOrb() {
  return (
    <div className="flex size-full items-center justify-center">
      <GlassOrb className="h-4/5 max-h-72" />
    </div>
  );
}

/** The frame around the sign in and sign up forms: a 3D picture beside the form. */
export function AuthShell({ children }: { readonly children: ReactNode }) {
  const [draw3d] = useState(canDraw3d);

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-2xl shadow-brand-900/25 backdrop-blur-xl lg:grid-cols-[1.05fr_1fr]">
      <aside className="hero-sky relative h-40 overflow-hidden text-white lg:h-auto lg:min-h-[min(34rem,calc(100svh-8rem))]">
        <div aria-hidden="true" className="hero-grid absolute inset-0" />
        <div aria-hidden="true" className="absolute inset-0 lg:bottom-36">
          {draw3d ? (
            <Suspense fallback={null}>
              <HeroScene centred fallback={<StillOrb />} />
            </Suspense>
          ) : (
            <StillOrb />
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 hidden bg-linear-to-t from-brand-900 via-brand-900/80 to-transparent p-8 pt-14 lg:block">
          <p className="text-2xl font-semibold leading-tight tracking-tight">
            One account. <span className="text-sheen">Four ways to learn.</span>
          </p>
          <ul className="mt-4 space-y-2 text-sm text-brand-100">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-center gap-2.5">
                <span aria-hidden="true" className="glass-ball glass-ball-pale size-2.5 shrink-0" />
                {promise}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex flex-col justify-center p-6 sm:px-10 sm:py-7">{children}</div>
    </div>
  );
}
