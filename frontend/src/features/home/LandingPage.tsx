import type { ReactNode } from "react";
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";

import type { AuthUser } from "@/api/types";
import { Button } from "@/components/Button";
import { SectionTitle } from "@/components/Hero";
import { Reveal } from "@/components/Reveal";
import { canDraw3d } from "@/components/scene3d/support";
import { TiltCard } from "@/components/TiltCard";

import { HowItWorks } from "../papers/HowItWorks";
import { StillPicture } from "./StillPicture";

// three.js is large, so it arrives after the words, and only where it can run.
const HeroScene = lazy(() => import("@/components/scene3d/HeroScene"));

/** The welcome page for a visitor who is not a signed-in student. */
export function LandingPage({ user }: { readonly user: AuthUser | null }) {
  return (
    <div className="space-y-24 pb-6 sm:space-y-28">
      <LandingHero signedOut={!user} />
      <Facts />
      <Components />
      <Journey />
      <Reveal>
        <HowItWorks />
      </Reveal>
      <ClosingCall signedOut={!user} />
    </div>
  );
}

function LandingHero({ signedOut }: { readonly signedOut: boolean }) {
  const [draw3d] = useState(canDraw3d);

  return (
    // As wide as the window, and pulled up so the floating menu sits on top of it.
    <section className="relative left-1/2 -mt-[6.25rem] w-screen -translate-x-1/2 overflow-hidden rounded-b-[2.5rem] bg-brand-900 text-white sm:-mt-[7.5rem] sm:rounded-b-[4rem]">
      <div aria-hidden="true" className="hero-sky absolute inset-0" />
      <div aria-hidden="true" className="hero-grid absolute inset-0" />
      <div aria-hidden="true" className="absolute inset-0">
        {draw3d ? (
          <Suspense fallback={null}>
            <HeroScene fallback={<StillPicture />} />
          </Suspense>
        ) : (
          <StillPicture />
        )}
      </div>
      {/* Keeps the words readable where the picture passes behind them. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-brand-900 via-brand-900/60 to-transparent lg:bg-linear-to-r lg:from-brand-900/95 lg:via-brand-900/45 lg:to-transparent"
      />

      <div className="relative mx-auto flex min-h-[46rem] max-w-6xl flex-col justify-end px-5 pb-24 pt-64 sm:px-8 lg:min-h-[min(54rem,100svh)] lg:justify-center lg:pb-28 lg:pt-40">
        <div className="max-w-2xl">
          <p
            className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-100 backdrop-blur"
            style={{ animationDelay: "0.1s" }}
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-300 opacity-70" />
              <span className="inline-flex size-2 rounded-full bg-brand-200" />
            </span>
            A/L Chemistry Study Hub
          </p>

          <h1
            className="animate-rise mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl"
            style={{ animationDelay: "0.2s" }}
          >
            Practise a past paper <span className="text-sheen sm:block">and get it marked</span>
          </h1>

          <p
            className="animate-rise mt-6 max-w-lg text-base leading-relaxed text-brand-100/90 sm:text-lg"
            style={{ animationDelay: "0.35s" }}
          >
            Answer on screen, or photograph your written answers and your MCQ sheet. Every mark
            comes with the reason behind it, and anything the system is unsure about goes to a
            teacher.
          </p>

          <div
            className="animate-rise mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: "0.5s" }}
          >
            <Link to="/papers">
              <Button variant="light" size="lg">
                Browse papers
                <Arrow />
              </Button>
            </Link>
            <Link to="/practice">
              <Button size="lg" className="ring-4 ring-brand-300/40">
                Make a practice paper
              </Button>
            </Link>
            {signedOut && (
              <Link
                to="/register"
                className="rounded-full px-3 py-2 text-sm font-medium text-brand-100 underline-offset-4 hover:text-white hover:underline"
              >
                Create a free account
              </Link>
            )}
          </div>

          <ul
            className="animate-rise mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-100/80"
            style={{ animationDelay: "0.65s" }}
          >
            {[
              "Marked point by point",
              "A teacher checks the unsure ones",
              "English and Sinhala",
            ].map((promise) => (
              <li key={promise} className="flex items-center gap-2">
                <Tick />
                {promise}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <MarkedExample />
    </section>
  );
}

/** A taste of what marking looks like, floating in front of the molecule. */
function MarkedExample() {
  return (
    <div
      aria-hidden="true"
      className="animate-rise absolute bottom-10 right-[4%] hidden w-72 xl:block"
      style={{ animationDelay: "1.6s" }}
    >
      <div className="animate-float rounded-2xl border border-white/20 bg-white/10 p-4 shadow-2xl shadow-black/30 backdrop-blur-xl">
        <p className="font-mono text-xs text-brand-100/80">1(b) concentration of NaOH</p>
        <ul className="mt-3 space-y-2 text-xs">
          <Point ok label="Moles of HCl" by="checker" />
          <Point ok={false} label="Mole ratio stated" by="teacher" />
          <Point ok label="Unit correct" by="checker" />
        </ul>
        <p className="mt-3 border-t border-white/15 pt-2.5 text-right text-xs text-brand-100/80">
          <strong className="text-base font-semibold text-white">2</strong> / 3 marks
        </p>
      </div>
    </div>
  );
}

function Point({
  ok,
  label,
  by,
}: {
  readonly ok: boolean;
  readonly label: string;
  readonly by: string;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
          ok ? "bg-emerald-400/90 text-emerald-950" : "bg-rose-400/90 text-rose-950"
        }`}
      >
        {ok ? "✓" : "✕"}
      </span>
      <span className="text-white">{label}</span>
      <span className="ml-auto text-brand-100/70">{by}</span>
    </li>
  );
}

const FACTS = [
  { figure: "14", label: "syllabus units covered" },
  { figure: "4", label: "tools under one sign-in" },
  { figure: "2", label: "languages: English and Sinhala" },
  { figure: "0", label: "marks decided by AI alone" },
];

function Facts() {
  return (
    <section aria-label="At a glance" className="relative z-10 !-mt-14">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {FACTS.map((fact, index) => (
          <li key={fact.label}>
            <Reveal delay={index * 90} className="h-full">
              <div className="h-full rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xl shadow-brand-900/10 backdrop-blur-xl">
                <p className="bg-gradient-to-br from-brand-400 to-brand-900 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl">
                  {fact.figure}
                </p>
                <p className="mt-1.5 text-sm text-slate-600">{fact.label}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The four components of J26-SE-364, one sign-in for all of them.
const COMPONENTS = [
  {
    to: "/lab",
    title: "Virtual Chemistry Lab",
    text: "Practise NIE handbook practicals step by step in a 3D lab, in English or Sinhala.",
    tone: "from-brand-300 to-brand-500",
    icon: (
      <path
        d="M9 3h6M10 3v6.2L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.2V3M7.5 15h9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    to: "/papers",
    title: "Past papers & marking",
    text: "Answer real past papers and get every mark explained, point by point.",
    tone: "from-brand-400 to-brand-700",
    icon: (
      <path
        d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M8.5 14.5l2.3 2.3 4.7-5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    to: "/planning",
    title: "Study plan",
    text: "A weekly plan built from what you have mastered and what the exam weighs most.",
    tone: "from-brand-500 to-brand-800",
    icon: (
      <path
        d="M5 6.5A1.5 1.5 0 0 1 6.5 5h11A1.5 1.5 0 0 1 19 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 17.5zM5 9.5h14M9 3.5v3M15 3.5v3M8.5 13h3M8.5 16h6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    to: "/tutor",
    title: "AI tutor",
    text: "Ask questions, get hints and review your mistakes with a bilingual Chemistry tutor.",
    tone: "from-brand-600 to-brand-900",
    icon: (
      <path
        d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 4v-4A2.5 2.5 0 0 1 5 12.5zM9 8.5h6M9 11.5h3.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
];

function Components() {
  return (
    <section aria-labelledby="components-title">
      <Reveal>
        <SectionTitle lead="One account works across all four parts.">
          <span id="components-title">Everything in one place</span>
        </SectionTitle>
      </Reveal>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {COMPONENTS.map((item, index) => (
          <li key={item.to}>
            <Reveal delay={index * 90} className="h-full">
              <TiltCard className="rounded-3xl border border-white/80 bg-white/85 shadow-xl shadow-brand-900/10 backdrop-blur-xl hover:shadow-2xl hover:shadow-brand-900/20">
                <Link to={item.to} className="group flex h-full flex-col rounded-3xl p-6">
                  <span
                    className={`flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg shadow-brand-900/25 [transform:translateZ(36px)] ${item.tone}`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="size-7" aria-hidden="true">
                      {item.icon}
                    </svg>
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900 [transform:translateZ(24px)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 [transform:translateZ(16px)]">
                    {item.text}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 [transform:translateZ(24px)]">
                    Open
                    <Arrow className="transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </TiltCard>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

// How the four parts hand over to each other.
const JOURNEY = [
  { step: "Learn", text: "Do the practical in the virtual lab." },
  { step: "Practise", text: "Sit a past paper or make your own." },
  { step: "Get marked", text: "See each mark and why you got it." },
  { step: "Plan", text: "Your weak units go into your study plan." },
  { step: "Ask", text: "The tutor explains what you missed." },
];

function Journey() {
  return (
    <section aria-labelledby="journey-title">
      <Reveal>
        <SectionTitle lead="Each part passes what it learns about you to the next one.">
          <span id="journey-title">One loop, from lab to exam</span>
        </SectionTitle>
      </Reveal>
      <ol className="relative grid gap-4 sm:grid-cols-5">
        <span
          aria-hidden="true"
          className="absolute left-[10%] right-[10%] top-6 hidden h-px bg-gradient-to-r from-brand-200 via-brand-400 to-brand-200 sm:block"
        />
        {JOURNEY.map((item, index) => (
          <li key={item.step}>
            <Reveal
              delay={index * 110}
              className="relative flex gap-4 sm:flex-col sm:items-center sm:text-center"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-800 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 ring-4 ring-slate-50">
                {index + 1}
              </span>
              <div>
                <p className="font-semibold text-slate-900">{item.step}</p>
                <p className="mt-1 text-sm text-slate-600">{item.text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ClosingCall({ signedOut }: { readonly signedOut: boolean }) {
  return (
    <Reveal>
      <section
        aria-labelledby="closing-title"
        className="relative overflow-hidden rounded-[2.5rem] bg-brand-900 px-6 py-16 text-center text-white shadow-2xl shadow-brand-900/30 sm:px-12 sm:py-20"
      >
        <div aria-hidden="true" className="hero-sky absolute inset-0" />
        <Orbit className="-left-24 -top-24 size-80" />
        <Orbit className="-bottom-32 -right-20 size-96" reverse />

        <div className="relative mx-auto max-w-2xl">
          <h2 id="closing-title" className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Start with <span className="text-sheen">one paper</span>
          </h2>
          <p className="mt-4 text-brand-100/90 sm:text-lg">
            Pick a paper, answer it your way, and see exactly where each mark went.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/papers">
              <Button variant="light" size="lg">
                Pick your first paper
                <Arrow />
              </Button>
            </Link>
            {signedOut && (
              <Link to="/register">
                <Button variant="glass" size="lg">
                  Sign up free
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>
    </Reveal>
  );
}

/** A slowly turning ring with two electrons on it. Decoration only. */
function Orbit({
  className,
  reverse = false,
}: {
  readonly className: string;
  readonly reverse?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`animate-orbit absolute rounded-full border border-white/15 ${className}`}
      style={reverse ? { animationDirection: "reverse" } : undefined}
    >
      <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-brand-200 shadow-[0_0_18px_4px_rgb(151_202_219/0.7)]" />
      <span className="absolute -bottom-1 left-1/4 size-2 rounded-full bg-brand-400 shadow-[0_0_14px_3px_rgb(1_138_190/0.8)]" />
    </div>
  );
}

function Arrow({ className = "" }: { readonly className?: string }): ReactNode {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={`size-4 ${className}`} aria-hidden="true">
      <path
        d="M4 10h12m0 0-4.5-4.5M16 10l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4 text-brand-200" aria-hidden="true">
      <path
        d="M4.5 10.5 8.5 14l7-8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
