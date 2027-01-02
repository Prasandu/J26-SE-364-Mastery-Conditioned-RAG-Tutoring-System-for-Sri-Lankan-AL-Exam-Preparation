import { Link } from "react-router-dom";

import { Logo } from "./Logo";

/** `wide` is the width of the pages above it; the lab keeps the narrower one. */
export function Footer({ wide = true }: { wide?: boolean }) {
  return (
    <footer className="mt-20 px-4 pb-6 sm:px-6">
      <div
        className={`mx-auto ${wide ? "max-w-[97rem]" : "max-w-6xl"} rounded-[2rem] border border-white/80 bg-white/75 px-6 py-10 shadow-glass backdrop-blur-xl sm:px-10`}
      >
        <div className="grid gap-8 text-sm sm:grid-cols-3">
          <div>
            <p className="flex items-center gap-2 font-semibold text-slate-900">
              <Logo className="size-5 text-brand-600" />
              A/L Chemistry Study Hub
            </p>
            <p className="mt-2 text-slate-500">
              A virtual lab, marked past papers, a study plan and an AI tutor, under one sign-in.
            </p>
            <Link
              to="/about"
              className="mt-3 inline-block font-medium text-brand-600 hover:text-brand-700 hover:underline"
            >
              About this project
            </Link>
          </div>
          <div>
            <p className="font-medium text-slate-900">Research project</p>
            <p className="mt-2 text-slate-500">
              J26-SE-364, SLIIT
              <br />
              Supervisor: Ms. Suriyaa Kumari
            </p>
          </div>
          <div>
            <p className="font-medium text-slate-900">Please note</p>
            <p className="mt-2 text-slate-500">
              A research prototype. Marks here are not official and do not affect any school or
              G.C.E. (A/L) result.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
