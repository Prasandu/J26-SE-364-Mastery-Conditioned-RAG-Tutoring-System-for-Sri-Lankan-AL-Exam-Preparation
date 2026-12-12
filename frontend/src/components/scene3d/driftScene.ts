// The quiet 3D picture behind every page: a few glossy molecules drifting near the
// edges of the window, with bubbles rising between them. Built to be cheap: no real
// glass, a low pixel ratio, and half the usual frame rate.

import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  FogExp2,
  MathUtils,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
} from "three";
import type { CanvasTexture, Group } from "three";

import {
  buildSmall,
  disposeAll,
  FIELD_OF_VIEW,
  makeLook,
  makeRenderer,
  makeShapes,
  roomReflections,
  runScene,
  seeded,
  softDot,
  viewHeightAt,
} from "./parts";
import type { Kind, Scene3d, SceneOptions } from "./parts";

const PAGE_TINT = 0xe9f2f7; // far molecules fade into the page colour
const CAMERA_DISTANCE = 12;
const FRAME_GAP = 30; // milliseconds: about 30 pictures a second
const SCROLL_PULL = 0.004; // scene units a molecule rises per pixel scrolled

// Where each molecule rests: across and up the window (-0.5 to 0.5), depth, kind, size.
// They keep to the edges so they never sit behind the middle of a page.
const DRIFTERS: [number, number, number, Kind, number][] = [
  [-0.44, 0.3, 0, "methane", 1.25],
  [0.45, 0.34, -2, "water", 1.3],
  [-0.4, -0.33, -3, "carbonDioxide", 1.2],
  [0.42, -0.24, -1, "methane", 1.4],
  [0.3, 0.44, -7, "carbonDioxide", 1.1],
  [-0.27, -0.45, -6, "water", 1.1],
  [-0.47, 0, -7, "water", 1],
  [0.48, 0.04, -6, "methane", 1],
  [0.06, 0.46, -9, "methane", 1],
];

interface Drifter {
  group: Group;
  size: number;
  across: number;
  up: number;
  depth: number;
  spin: Vector3;
  phase: number;
}

const BUBBLES = 70;
const BUBBLE_TOP = 6;

function buildBubbles(dot: CanvasTexture): { points: Points; speeds: Float32Array } {
  const random = seeded(59);
  const positions = new Float32Array(BUBBLES * 3);
  const speeds = new Float32Array(BUBBLES);
  for (let index = 0; index < BUBBLES; index += 1) {
    positions[index * 3] = (random() - 0.5) * 26;
    positions[index * 3 + 1] = (random() - 0.5) * 2 * BUBBLE_TOP;
    positions[index * 3 + 2] = -random() * 9;
    speeds[index] = 0.06 + random() * 0.16;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    map: dot,
    color: 0x3aa6cf,
    size: 0.16,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  return { points: new Points(geometry, material), speeds };
}

/** Wrap a height into the band -limit..limit, so a molecule that leaves comes back. */
function wrap(value: number, limit: number): number {
  return MathUtils.euclideanModulo(value + limit, limit * 2) - limit;
}

/**
 * Draw the backdrop on this canvas and keep it moving. Throws when the browser
 * cannot give a WebGL context.
 */
export function createAmbientScene(canvas: HTMLCanvasElement, { animate }: SceneOptions): Scene3d {
  const renderer = makeRenderer(canvas, 1.25);
  const scene = new Scene();
  scene.fog = new FogExp2(PAGE_TINT, 0.045);
  const reflections = roomReflections(renderer);
  scene.environment = reflections;

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  camera.position.set(0, 0, CAMERA_DISTANCE);

  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-4, 7, 6);
  scene.add(new AmbientLight(0xffffff, 0.7), key);

  const shapes = makeShapes();
  const look = makeLook(false);
  const dot = softDot();
  const random = seeded(31);

  const drifters: Drifter[] = DRIFTERS.map(([across, up, depth, kind, size]) => {
    const group = buildSmall(kind, shapes, look);
    group.scale.setScalar(size);
    group.rotation.set(random() * 6, random() * 6, random() * 6);
    scene.add(group);
    return {
      group,
      size,
      across,
      up,
      depth,
      spin: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.35),
      phase: random() * 6,
    };
  });

  const bubbles = buildBubbles(dot);
  scene.add(bubbles.points);

  function layout(width: number, height: number): void {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // On a narrow window the molecules shrink, so they stay at the edges.
    const shrink = MathUtils.clamp(camera.aspect / 1.5, 0.4, 1);
    for (const drifter of drifters) {
      drifter.group.scale.setScalar(drifter.size * shrink);
    }
  }

  const pointer = { x: 0, y: 0 };
  function onPointerMove(event: PointerEvent): void {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  let leanX = 0;
  let leanY = 0;

  function draw(seconds: number, step: number): void {
    const ease = Math.min(step * 2, 1);
    leanX = MathUtils.lerp(leanX, pointer.x, ease);
    leanY = MathUtils.lerp(leanY, pointer.y, ease);

    for (const drifter of drifters) {
      const viewHeight = viewHeightAt(CAMERA_DISTANCE - drifter.depth);
      const viewWidth = viewHeight * camera.aspect;
      // Near molecules move more than far ones, on scroll and under the pointer.
      const near = 1 + drifter.depth / 12;
      const rise = window.scrollY * SCROLL_PULL * near;
      const sway = Math.sin(seconds * 0.3 + drifter.phase) * 0.3;

      drifter.group.position.set(
        drifter.across * viewWidth +
          Math.cos(seconds * 0.2 + drifter.phase) * 0.25 -
          leanX * 0.3 * near,
        wrap(drifter.up * viewHeight + sway + rise, viewHeight / 2 + 1.6) + leanY * 0.2 * near,
        drifter.depth,
      );
      drifter.group.rotation.x += drifter.spin.x * step;
      drifter.group.rotation.y += drifter.spin.y * step;
      drifter.group.rotation.z += drifter.spin.z * step;
    }

    const positions = bubbles.points.geometry.getAttribute("position") as BufferAttribute;
    for (let index = 0; index < BUBBLES; index += 1) {
      const next = positions.getY(index) + bubbles.speeds[index] * step;
      positions.setY(index, next > BUBBLE_TOP ? -BUBBLE_TOP : next);
    }
    positions.needsUpdate = true;

    renderer.render(scene, camera);
  }

  const stop = runScene({ canvas, renderer, animate, layout, draw, frameGap: FRAME_GAP });

  return {
    dispose() {
      stop();
      window.removeEventListener("pointermove", onPointerMove);
      disposeAll(scene);
      dot.dispose();
      reflections.dispose();
      renderer.dispose();
    },
  };
}
