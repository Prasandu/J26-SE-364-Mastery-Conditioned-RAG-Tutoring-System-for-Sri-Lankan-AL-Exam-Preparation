import type { ReactNode } from "react";

import { createHeroScene } from "./benzeneScene";
import type { Scene3d, SceneOptions } from "./parts";
import { SceneCanvas } from "./SceneCanvas";

function startCentred(canvas: HTMLCanvasElement, options: SceneOptions): Scene3d {
  return createHeroScene(canvas, { ...options, centred: true });
}

interface Props {
  // true keeps the molecule in the middle of a small panel.
  readonly centred?: boolean;
  readonly fallback?: ReactNode;
}

/**
 * The benzene molecule. Load it with lazy(), so three.js is only downloaded by a
 * browser that can draw it.
 */
export default function HeroScene({ centred = false, fallback }: Props) {
  return <SceneCanvas start={centred ? startCentred : createHeroScene} fallback={fallback} />;
}
