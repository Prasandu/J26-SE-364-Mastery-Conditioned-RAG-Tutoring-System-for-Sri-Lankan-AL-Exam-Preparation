// Pieces shared by the 3D pictures: atoms, bonds, small molecules, the lit room they
// reflect, and the loop that keeps a picture moving. Plain three.js, no React in here.

import {
  ACESFilmicToneMapping,
  CanvasTexture,
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  PMREMGenerator,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Material, Object3D, Texture } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface Scene3d {
  dispose: () => void;
}

export interface SceneOptions {
  // false draws one finished picture and never moves (reduced-motion setting).
  animate: boolean;
}

export const FIELD_OF_VIEW = 32;
const UP = new Vector3(0, 1, 0);

export function easeOut(value: number): number {
  const t = MathUtils.clamp(value, 0, 1);
  return 1 - Math.pow(1 - t, 4);
}

// The same numbers on every visit, so the picture never looks unlucky.
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** How tall the camera's view is, in scene units, this far in front of it. */
export function viewHeightAt(distance: number): number {
  return 2 * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)) * distance;
}

/** A soft round dot, used for bubbles and for glows. */
export function softDot(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const half = size / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.45)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function makeRenderer(canvas: HTMLCanvasElement, maxPixelRatio: number): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  return renderer;
}

/** A lit room for glass and metal to reflect. Made in code: nothing to download. */
export function roomReflections(renderer: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const texture = pmrem.fromScene(room, 0.04).texture;
  disposeAll(room);
  pmrem.dispose();
  return texture;
}

export interface Look {
  carbon: Material;
  hydrogen: Material;
  oxygen: Material;
  bond: Material;
}

/**
 * The atom and bond materials. Real glass (light passing through) costs an extra
 * drawing pass, so only the home page hero asks for it.
 */
export function makeLook(realGlass: boolean): Look {
  return {
    // Polished blue, lit by the room around it.
    carbon: new MeshPhysicalMaterial({
      color: 0x0d63a5,
      roughness: 0.16,
      metalness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    hydrogen: realGlass
      ? new MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.04,
          transmission: 1,
          thickness: 0.9,
          ior: 1.5,
          attenuationColor: 0x97cadb,
          attenuationDistance: 1.4,
          clearcoat: 1,
        })
      : new MeshPhysicalMaterial({
          color: 0xdcecf3,
          roughness: 0.12,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
    oxygen: new MeshPhysicalMaterial({
      color: 0xe0485a,
      roughness: 0.2,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
    bond: new MeshPhysicalMaterial({ color: 0xd6e8ee, roughness: 0.22, metalness: 0.9 }),
  };
}

export interface Shapes {
  sphere: SphereGeometry;
  smallSphere: SphereGeometry;
  rod: CylinderGeometry;
}

export function makeShapes(): Shapes {
  return {
    sphere: new SphereGeometry(1, 56, 40),
    smallSphere: new SphereGeometry(1, 28, 20),
    rod: new CylinderGeometry(1, 1, 1, 20),
  };
}

export function atom(
  shapes: Shapes,
  material: Material,
  radius: number,
  at: Vector3,
  detailed = true,
): Mesh {
  const mesh = new Mesh(detailed ? shapes.sphere : shapes.smallSphere, material);
  mesh.scale.setScalar(radius);
  mesh.position.copy(at);
  return mesh;
}

/** A rod from one point to another. Its length is kept so it can grow in. */
export function bond(
  shapes: Shapes,
  material: Material,
  from: Vector3,
  to: Vector3,
  radius: number,
): Mesh {
  const mesh = new Mesh(shapes.rod, material);
  const along = new Vector3().subVectors(to, from);
  const length = along.length();
  mesh.position.copy(from).addScaledVector(along, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, along.normalize());
  mesh.scale.set(radius, length, radius);
  mesh.userData.length = length;
  return mesh;
}

export type Kind = "water" | "carbonDioxide" | "methane";

function armsOf(kind: Kind): Vector3[] {
  if (kind === "water") {
    const half = MathUtils.degToRad(104.5 / 2);
    return [
      new Vector3(Math.sin(half), Math.cos(half), 0),
      new Vector3(-Math.sin(half), Math.cos(half), 0),
    ];
  }
  if (kind === "carbonDioxide") {
    return [new Vector3(1, 0, 0), new Vector3(-1, 0, 0)];
  }
  return [
    new Vector3(1, 1, 1),
    new Vector3(-1, -1, 1),
    new Vector3(-1, 1, -1),
    new Vector3(1, -1, -1),
  ];
}

/** A small molecule: one atom in the middle with the others around it. */
export function buildSmall(kind: Kind, shapes: Shapes, look: Look): Group {
  const group = new Group();
  const centre = new Vector3();
  const middle = kind === "water" ? look.oxygen : look.carbon;
  const outer = kind === "carbonDioxide" ? look.oxygen : look.hydrogen;
  const reach = kind === "carbonDioxide" ? 0.78 : 0.62;

  group.add(atom(shapes, middle, 0.3, centre, false));
  for (const arm of armsOf(kind)) {
    const at = arm.normalize().multiplyScalar(reach);
    group.add(bond(shapes, look.bond, centre, at, 0.05));
    group.add(atom(shapes, outer, kind === "carbonDioxide" ? 0.26 : 0.19, at, false));
  }
  return group;
}

/** Free the shapes and materials of everything under `root`, each once. */
export function disposeAll(root: Object3D): void {
  const done = new Set<{ dispose: () => void }>();
  root.traverse((item) => {
    const mesh = item as Partial<Mesh>;
    const used = [
      mesh.geometry,
      ...(Array.isArray(mesh.material) ? mesh.material : [mesh.material]),
    ];
    for (const part of used) {
      if (part && !done.has(part)) {
        done.add(part);
        part.dispose();
      }
    }
  });
}

interface Loop {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  animate: boolean;
  // Fit the picture to the canvas, whose size is given in CSS pixels.
  layout: (width: number, height: number) => void;
  // Draw the picture `seconds` after the start; `step` is the time since the last one.
  draw: (seconds: number, step: number) => void;
  // Shortest time between two pictures, in milliseconds. 0 draws every frame.
  frameGap?: number;
}

/**
 * Keep a picture fitted and moving. It rests while the canvas is off screen or the
 * tab is hidden, and draws one finished picture when `animate` is false.
 * Returns the function that stops it.
 */
export function runScene({ canvas, renderer, animate, layout, draw, frameGap = 0 }: Loop) {
  const holder = canvas.parentElement ?? canvas;
  let started: number | null = null;
  let last = 0;
  let onScreen = true;

  function fit(): void {
    const width = Math.max(holder.clientWidth, 1);
    const height = Math.max(holder.clientHeight, 1);
    renderer.setSize(width, height, false);
    layout(width, height);
  }

  function frame(now: number): void {
    if (now - last < frameGap) {
      return;
    }
    started ??= now;
    // A long gap means the tab was away: do not jump.
    const step = Math.min((now - last) / 1000, 0.1);
    last = now;
    draw((now - started) / 1000, step);
  }

  function run(): void {
    const active = animate && onScreen && !document.hidden;
    renderer.setAnimationLoop(active ? frame : null);
  }

  const resized = new ResizeObserver(() => {
    fit();
    if (!animate) {
      draw(60, 1);
    }
  });
  resized.observe(holder);

  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    run();
  });
  seen.observe(canvas);

  document.addEventListener("visibilitychange", run);

  fit();
  if (animate) {
    run();
  } else {
    draw(60, 1);
  }

  return () => {
    renderer.setAnimationLoop(null);
    resized.disconnect();
    seen.disconnect();
    document.removeEventListener("visibilitychange", run);
  };
}
