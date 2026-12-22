import { lazy, Suspense, useState } from "react";

import { canDraw3d } from "./scene3d/support";

// three.js is large, so it arrives after the page, and only where it can run.
const AmbientScene = lazy(() => import("./scene3d/AmbientScene"));

interface Props {
  // false leaves out the moving molecules: a page that has its own 3D picture, or
  // one where the student should not be distracted.
  readonly moving?: boolean;
}

/** The soft blue room behind the whole app, with molecules drifting in it. */
export function Backdrop({ moving = true }: Props) {
  const [draw3d] = useState(canDraw3d);

  return (
    <div
      aria-hidden="true"
      className="page-sky pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute -left-32 -top-40 size-[34rem] rounded-full bg-brand-200/45 blur-3xl" />
      <div className="absolute -right-40 top-20 size-[30rem] rounded-full bg-brand-400/20 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 size-[28rem] rounded-full bg-brand-100/50 blur-3xl" />
      <div className="page-grid absolute inset-0" />
      {moving && draw3d && (
        <div className="absolute inset-0 opacity-90">
          <Suspense fallback={null}>
            <AmbientScene />
          </Suspense>
        </div>
      )}
    </div>
  );
}
