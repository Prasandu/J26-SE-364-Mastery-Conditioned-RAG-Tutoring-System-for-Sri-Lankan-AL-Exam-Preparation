import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

import type { Scene3d, SceneOptions } from "./parts";

interface Props {
  // Starts a picture on the canvas. It may throw when WebGL is refused.
  readonly start: (canvas: HTMLCanvasElement, options: SceneOptions) => Scene3d;
  // Shown instead when the picture cannot be drawn.
  readonly fallback?: ReactNode;
}

/** A canvas that fills its parent and runs one 3D picture for as long as it is shown. */
export function SceneCanvas({ start, fallback = null }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const scene = start(canvas, { animate: !still });
      return () => scene.dispose();
    } catch {
      // No WebGL after all (blocked, or the graphics driver refused).
      setFailed(true);
      return undefined;
    }
  }, [start]);

  if (failed) {
    return fallback;
  }
  return <canvas ref={canvasRef} aria-hidden="true" className="hero-fade-in block size-full" />;
}
