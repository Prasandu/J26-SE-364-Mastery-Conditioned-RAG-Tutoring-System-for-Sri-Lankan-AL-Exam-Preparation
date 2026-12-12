import { createAmbientScene } from "./driftScene";
import { SceneCanvas } from "./SceneCanvas";

/** The drifting molecules behind every page. Load it with lazy(). */
export default function AmbientScene() {
  return <SceneCanvas start={createAmbientScene} />;
}
