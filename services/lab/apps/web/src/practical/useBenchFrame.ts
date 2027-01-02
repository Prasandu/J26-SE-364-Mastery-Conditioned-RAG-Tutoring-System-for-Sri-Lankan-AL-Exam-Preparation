import { useEffect, useMemo, useState } from 'react';
import { extentOf, sceneAfter, type BenchSpec } from './benchModel';
import { frameAt, stepDuration, type Frame } from './choreography';

const still = () =>
  typeof window.matchMedia !== 'function' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The bench as it looks now. When one more step has been accepted, its movement plays once;
 * opening a saved practical, going back or starting a new trial shows the bench directly.
 */
export function useBenchFrame(spec: BenchSpec, step: number, speed = 1) {
  const rest = useMemo(() => sceneAfter(spec, step), [spec, step]);
  const previous = useMemo(() => sceneAfter(spec, Math.max(0, step - 1)), [spec, step]);
  const extent = useMemo(
    () => extentOf([0, ...spec.steps.keys()].map((i) => sceneAfter(spec, i))),
    [spec],
  );
  const acted = spec.steps[step - 1];
  const duration = acted ? stepDuration(acted) / speed : 0;
  const [shown, setShown] = useState({ step, progress: 1 });
  if (shown.step !== step)
    setShown({ step, progress: step === shown.step + 1 && !still() ? 0 : 1 });
  const at = shown.step === step ? shown.progress : 1;
  const moving = at < 1;
  useEffect(() => {
    if (!moving) return;
    let handle = 0;
    let begun: number | null = null;
    const tick = (now: number) => {
      begun ??= now;
      const progress = Math.min(1, (now - begun) / duration);
      setShown({ step, progress });
      if (progress < 1) handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [step, duration, moving]);
  const frame: Frame =
    moving && acted ? frameAt(previous, rest, acted, at) : { scene: rest, effects: [] };
  return { frame, rest, extent, moving };
}
