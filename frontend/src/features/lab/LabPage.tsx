import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";

// Component 1 - Intelligent Virtual Chemistry Laboratory. Its 3D workbench is its
// own app (services/lab/apps/web: pnpm workspace, React Three Fiber and the deterministic
// simulation core in services/lab/packages/simulation-core), so this page shows it in a
// frame rather than re-hosting it here. In development the lab's own server is passed
// through at /lab-app/ (see vite.config.ts), so the lab shares this site's address.
const LAB_URL = import.meta.env.VITE_LAB_URL ?? "/lab-app/";

type LabState = "checking" | "ready" | "missing";

/**
 * Whether the lab answers at `url`. Only a lab on this site's own address can be
 * asked; one hosted elsewhere is simply shown.
 */
function useLabState(url: string): { state: LabState; retry: () => void } {
  const sameSite = url.startsWith("/");
  const [state, setState] = useState<LabState>(sameSite ? "checking" : "ready");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!sameSite) {
      return undefined;
    }
    const stop = new AbortController();
    fetch(url, { signal: stop.signal })
      .then((reply) => (reply.ok ? reply.text() : ""))
      // The lab's own page loads its files from under `url`. Anything else that
      // answers here (this app's "not found" page, say) is not the lab.
      .then((page) => setState(page.includes(`"${url}`) ? "ready" : "missing"))
      .catch(() => {
        if (!stop.signal.aborted) {
          setState("missing");
        }
      });
    return () => stop.abort();
  }, [url, sameSite, attempt]);

  function retry() {
    setState("checking");
    setAttempt((count) => count + 1);
  }

  return { state, retry };
}

export function LabPage() {
  const { state, retry } = useLabState(LAB_URL);
  const frame = useRef<HTMLIFrameElement>(null);
  const [full, setFull] = useState(false);

  // An open practical fills the screen; its own "Practical library" button ends that.
  useEffect(() => {
    function listen(event: MessageEvent) {
      if (
        event.source !== null &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "virtual-lab:full-screen"
      ) {
        setFull(event.data.on === true);
      }
    }
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  useEffect(() => {
    if (!full) {
      return undefined;
    }
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [full]);

  return (
    // Wider than the other pages: a 3D workbench needs the room.
    // While full screen it must not be moved or positioned, or the frame is fixed to it.
    <div
      className={
        full
          ? "space-y-3"
          : "relative left-1/2 w-[min(100vw-1.5rem,100rem)] -translate-x-1/2 space-y-3"
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-2">
        <h1 className="text-lg font-semibold tracking-tight text-slate-900">
          Virtual Chemistry Lab
          <span className="ml-2 hidden text-sm font-normal text-slate-500 sm:inline">
            Practise NIE practicals before the real lab
          </span>
        </h1>
        <a
          href={LAB_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-full border border-slate-300 bg-white/80 px-4 py-1.5 text-sm font-medium text-slate-700 shadow-sm backdrop-blur transition hover:border-brand-300 hover:bg-white"
        >
          Open the Virtual Lab
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </header>

      {state === "ready" && (
        <iframe
          ref={frame}
          title="Virtual Chemistry Lab"
          src={LAB_URL}
          allow="fullscreen"
          className={
            full
              ? "fixed inset-0 z-[100] m-0 h-full w-full border-0 bg-white"
              : "block h-[calc(100svh-9.5rem)] min-h-[32rem] w-full rounded-3xl border border-white/80 bg-white shadow-glass"
          }
        />
      )}
      {state === "checking" && (
        <Card>
          <p className="text-sm text-slate-600">Opening the lab...</p>
        </Card>
      )}
      {state === "missing" && <LabMissing onRetry={retry} />}

      <div className="mx-auto max-w-3xl space-y-2 px-1 text-center text-sm">
        <p className="text-slate-600">
          Work through official NIE practical handbook experiments in a 3D laboratory, in English or
          Sinhala, in automatic, guided or manual mode. The simulation checks each step - safety,
          technique, measurement and completeness - and keeps a lab notebook and a practical
          competency estimate.
        </p>
        <p className="text-slate-500">
          AI assistance in the lab is not laboratory safety certification or a substitute for
          supervised practical work.
        </p>
      </div>
    </div>
  );
}

function LabMissing({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <Card className="mx-auto max-w-2xl">
      <h2 className="text-lg font-medium text-slate-900">The lab is not running</h2>
      <p className="mt-2 text-sm text-slate-600">
        The lab is its own program. Start it, then try again:
      </p>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-brand-900 px-4 py-3 text-sm text-brand-50">
        <code>{"cd services/lab\npnpm dev:web --base /lab-app/"}</code>
      </pre>
      <p className="mt-2 text-sm text-slate-500">
        Running <code>start-all.cmd</code> from the project folder starts it for you.
      </p>
      <Button className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </Card>
  );
}
