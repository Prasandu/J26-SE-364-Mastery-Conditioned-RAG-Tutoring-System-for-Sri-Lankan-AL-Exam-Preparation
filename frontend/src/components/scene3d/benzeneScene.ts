// The big 3D picture: a benzene molecule that builds itself, turns slowly and leans
// towards the pointer, with small molecules and bubbles drifting behind it.

import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  FogExp2,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import type { CanvasTexture, Material } from "three";

import {
  atom,
  bond,
  buildSmall,
  disposeAll,
  easeOut,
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
import type { Kind, Look, Scene3d, SceneOptions, Shapes } from "./parts";

export interface HeroOptions extends SceneOptions {
  // true keeps the molecule in the middle of a small panel (sign in, sign up).
  // false puts it beside the words of a wide page, and lets it drift on scroll.
  centred?: boolean;
}

const NAVY = 0x001b48;
const CARBON_RING = 1.4; // distance of each carbon from the centre
const HYDROGEN_RING = 2.52;
const MOLECULE_WIDTH = 5.6;
const CAMERA_DISTANCE = 10.5;

// How long each part of the opening takes, in seconds.
const ATOMS_ARRIVE = 1.5;
const BONDS_START = 1.0;
const RING_START = 1.6;

interface Benzene {
  group: Group;
  atoms: Mesh[];
  bonds: Mesh[];
  ring: Mesh;
  electrons: Mesh[];
  glow: Sprite;
}

function buildBenzene(shapes: Shapes, look: Look, glowing: Material, dot: CanvasTexture): Benzene {
  const group = new Group();
  const atoms: Mesh[] = [];
  const bonds: Mesh[] = [];
  const random = seeded(7);

  const corner = (index: number, radius: number) => {
    const angle = (index * Math.PI) / 3 + Math.PI / 6;
    return new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  };

  for (let index = 0; index < 6; index += 1) {
    const carbonAt = corner(index, CARBON_RING);
    const hydrogenAt = corner(index, HYDROGEN_RING);
    bonds.push(
      bond(shapes, look.bond, carbonAt, corner(index + 1, CARBON_RING), 0.085),
      bond(shapes, look.bond, carbonAt, hydrogenAt, 0.07),
    );

    for (const [mesh, home] of [
      [atom(shapes, look.carbon, 0.46, carbonAt), carbonAt],
      [atom(shapes, look.hydrogen, 0.29, hydrogenAt), hydrogenAt],
    ] as const) {
      // Each atom starts far out and flies to its place.
      mesh.userData.home = home.clone();
      mesh.userData.start = home
        .clone()
        .multiplyScalar(3.4)
        .add(new Vector3(random() - 0.5, random() - 0.5, (random() - 0.5) * 6));
      mesh.userData.delay = atoms.length * 0.045;
      atoms.push(mesh);
    }
  }

  // The ring of shared electrons that makes benzene benzene.
  const ring = new Mesh(new TorusGeometry(0.84, 0.042, 16, 96), glowing);
  const electrons = [0, 1, 2].map(() => atom(shapes, glowing, 0.075, new Vector3(), false));

  const glow = new Sprite(
    new SpriteMaterial({
      map: dot,
      color: 0x3cc8ff,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.scale.setScalar(4.4);
  glow.position.z = -0.4;

  group.add(glow, ring, ...bonds, ...atoms, ...electrons);
  return { group, atoms, bonds, ring, electrons, glow };
}

interface Floater {
  group: Group;
  home: Vector3;
  spin: Vector3;
  phase: number;
}

// Where the small molecules sit: x, y, z, kind. Kept clear of the words on the left.
const FLOATERS: [number, number, number, Kind][] = [
  [-9.2, 3.6, -8, "water"],
  [6.6, 3.1, -6, "carbonDioxide"],
  [7.4, -2.6, -4.5, "methane"],
  [0.6, -3.3, -5.5, "water"],
  [-8.6, -4.2, -8, "methane"],
  [1.4, 3.6, -9, "carbonDioxide"],
  [9.5, 0.6, -9, "water"],
];

function buildFloaters(shapes: Shapes, look: Look): Floater[] {
  const random = seeded(23);
  return FLOATERS.map(([x, y, z, kind]) => {
    const group = buildSmall(kind, shapes, look);
    group.rotation.set(random() * 6, random() * 6, random() * 6);
    return {
      group,
      home: new Vector3(x, y, z),
      spin: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.5),
      phase: random() * 6,
    };
  });
}

const BUBBLES = 150;
const BUBBLE_TOP = 5;

function buildBubbles(dot: CanvasTexture): { points: Points; speeds: Float32Array } {
  const random = seeded(41);
  const positions = new Float32Array(BUBBLES * 3);
  const speeds = new Float32Array(BUBBLES);
  for (let index = 0; index < BUBBLES; index += 1) {
    positions[index * 3] = (random() - 0.5) * 22;
    positions[index * 3 + 1] = (random() - 0.5) * 2 * BUBBLE_TOP;
    positions[index * 3 + 2] = -random() * 10 + 2;
    speeds[index] = 0.08 + random() * 0.22;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    map: dot,
    color: 0x97cadb,
    size: 0.13,
    transparent: true,
    opacity: 0.85,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  return { points: new Points(geometry, material), speeds };
}

/**
 * Draw the scene on this canvas and keep it moving. Throws when the browser cannot
 * give a WebGL context, so the caller can show a still picture instead.
 */
export function createHeroScene(
  canvas: HTMLCanvasElement,
  { animate, centred = false }: HeroOptions,
): Scene3d {
  const renderer = makeRenderer(canvas, 1.75);
  const scene = new Scene();
  scene.fog = new FogExp2(NAVY, 0.05);
  const reflections = roomReflections(renderer);
  scene.environment = reflections;
  scene.environmentIntensity = 0.9;

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  camera.position.set(0, 0, CAMERA_DISTANCE);

  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(4, 6, 6);
  const rim = new PointLight(0x018abe, 90, 30);
  rim.position.set(-5, -2, 3);
  const fill = new PointLight(0x97cadb, 22, 30);
  fill.position.set(5, -4, -2);
  scene.add(new AmbientLight(0xffffff, 0.25), key, rim, fill);

  const shapes = makeShapes();
  const look = makeLook(true);
  const glowing = new MeshStandardMaterial({
    color: 0x018abe,
    emissive: 0x18b6ff,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const dot = softDot();

  const benzene = buildBenzene(shapes, look, glowing, dot);
  // rig leans towards the pointer; tilt sets the resting angle; the molecule spins inside.
  const rig = new Group();
  const tilt = new Group();
  tilt.rotation.set(-0.55, 0.4, 0.1);
  tilt.add(benzene.group);
  rig.add(tilt);
  scene.add(rig);

  const floaters = buildFloaters(shapes, look);
  for (const floater of floaters) {
    floater.group.position.copy(floater.home);
    scene.add(floater.group);
  }

  const bubbles = buildBubbles(dot);
  scene.add(bubbles.points);

  let restX = 0;
  let restY = 0;

  function layout(width: number, height: number): void {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const viewHeight = viewHeightAt(CAMERA_DISTANCE);
    const viewWidth = viewHeight * camera.aspect;

    if (centred) {
      restX = 0;
      restY = viewHeight * 0.06;
      // A wide, short strip (a phone) can give the molecule more of its height.
      const room = Math.min(viewWidth * 0.82, viewHeight * (camera.aspect > 2 ? 0.85 : 0.62));
      rig.scale.setScalar(Math.min(0.9, room / MOLECULE_WIDTH));
      return;
    }
    // On a wide screen the molecule sits to the right of the words; on a phone it
    // sits above them, smaller.
    const wide = camera.aspect > 1.15;
    restX = wide ? viewWidth * 0.255 : viewWidth * 0.12;
    restY = wide ? 0.3 : viewHeight * 0.3;
    const room = wide ? viewWidth * 0.38 : Math.min(viewWidth * 0.62, viewHeight * 0.3);
    rig.scale.setScalar(Math.min(0.8, room / MOLECULE_WIDTH));
  }

  const pointer = { x: 0, y: 0 };
  function onPointerMove(event: PointerEvent): void {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  const moving = new Vector3();

  /** Put everything where it belongs `seconds` after the start, and draw it. */
  function draw(seconds: number, step: number): void {
    for (const mesh of benzene.atoms) {
      const arrived = easeOut((seconds - mesh.userData.delay) / ATOMS_ARRIVE);
      mesh.position.lerpVectors(mesh.userData.start, mesh.userData.home, arrived);
    }
    const grown = easeOut((seconds - BONDS_START) / 0.8);
    for (const mesh of benzene.bonds) {
      mesh.visible = grown > 0;
      mesh.scale.y = mesh.userData.length * Math.max(grown, 0.001);
    }
    const lit = easeOut((seconds - RING_START) / 1);
    benzene.ring.visible = lit > 0;
    benzene.ring.scale.setScalar(Math.max(lit, 0.001));
    benzene.glow.material.opacity = lit * 0.55;
    benzene.electrons.forEach((electron, index) => {
      const angle = seconds * 1.6 + (index * Math.PI * 2) / 3;
      electron.visible = lit > 0.5;
      electron.position.set(Math.cos(angle) * 0.84, Math.sin(angle) * 0.84, 0);
    });

    benzene.group.rotation.z = seconds * 0.14;

    // Lean towards the pointer, and drift up and turn as the page scrolls away.
    const scrolled = centred ? 0 : Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5);
    const ease = Math.min(step * 3, 1);
    rig.rotation.x = MathUtils.lerp(rig.rotation.x, pointer.y * 0.22 + scrolled * 0.5, ease);
    rig.rotation.y = MathUtils.lerp(rig.rotation.y, pointer.x * 0.34 + scrolled * 0.35, ease);
    rig.position.set(restX, restY + Math.sin(seconds * 0.7) * 0.09 + scrolled * 1.4, 0);

    for (const floater of floaters) {
      floater.group.rotation.x += floater.spin.x * step;
      floater.group.rotation.y += floater.spin.y * step;
      floater.group.rotation.z += floater.spin.z * step;
      moving.copy(floater.home);
      moving.y += Math.sin(seconds * 0.35 + floater.phase) * 0.35;
      moving.x += Math.cos(seconds * 0.22 + floater.phase) * 0.25 - pointer.x * 0.25;
      floater.group.position.copy(moving);
    }

    const positions = bubbles.points.geometry.getAttribute("position") as BufferAttribute;
    for (let index = 0; index < BUBBLES; index += 1) {
      const next = positions.getY(index) + bubbles.speeds[index] * step;
      positions.setY(index, next > BUBBLE_TOP ? -BUBBLE_TOP : next);
    }
    positions.needsUpdate = true;

    renderer.render(scene, camera);
  }

  const stop = runScene({ canvas, renderer, animate, layout, draw });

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
