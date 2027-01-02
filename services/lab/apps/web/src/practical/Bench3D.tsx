import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, useState } from 'react';
import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  FrontSide,
  LatheGeometry,
  Mesh as MeshObject,
  MeshBasicMaterial,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type Texture,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { halfWidth, heightOf, holderOf, labelRows, nameOf, nameX, onShelf, SHELF, standsOf, type BenchItem, type Extent, type Stand, type Vec3, type Wire } from './benchModel';
import type { Effect } from './choreography';
import type { BenchViewProps } from './Bench2D';
import { Contact, Detail, Ripples, Vapour } from './effects3d';
import { Instrument3D, Pipe, Travellers } from './Instrument3D';

/** A dark room with a tall window, two ceiling panels and a lamp: what shiny glass reflects. */
function buildSurroundings() {
  const room = new Scene();
  const shape = new BoxGeometry(1, 1, 1);
  const materials: MeshBasicMaterial[] = [];
  const add = (at: Vec3, size: Vec3, colour: string, power = 1, inside = false) => {
    const material = new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power), side: inside ? BackSide : FrontSide });
    materials.push(material);
    const mesh = new MeshObject(shape, material);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    room.add(mesh);
  };
  add([0, 2, 0], [18, 10, 18], '#8fa2ad', 0.5, true);
  add([0, -2.6, 0], [17, 0.4, 17], '#57646c', 0.5);
  for (const z of [3.1, 4.6]) add([-8.6, 2.6, z], [0.2, 4.6, 1.1], '#eaf5ff', 9);
  add([-3, 6.7, 2], [1.5, 0.1, 5], '#fff6e6', 11);
  add([3.4, 6.7, 2], [1.5, 0.1, 5], '#fff6e6', 11);
  add([8.6, 1.8, 1], [0.1, 3, 1.3], '#dbeaf5', 4);
  add([0, 1.4, 8.8], [7, 0.7, 0.1], '#ffffff', 2);
  return { room, free: () => (shape.dispose(), materials.forEach((m) => m.dispose())) };
}
function Studio() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const generator = new PMREMGenerator(gl);
    const { room, free } = buildSurroundings();
    const target = generator.fromScene(room, 0.012);
    // eslint-disable-next-line react-hooks/immutability -- three.js scenes are configured by assignment
    scene.environment = target.texture;
    scene.environmentIntensity = 0.7;
    free();
    generator.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, invalidate]);
  // three.js keeps one reflection table for the life of the page, and the table remembers every
  // renderer that has used it. Letting go of it here frees this bench; it is loaded again when
  // needed. A layout effect, because the scene is still whole when it is cleaned up.
  useLayoutEffect(
    () => () => {
      scene.traverse((object) => {
        if (!(object instanceof MeshObject) || Array.isArray(object.material)) return;
        const used = gl.properties.get(object.material) as { uniforms?: { dfgLUT?: { value: Texture | null } } };
        used.uniforms?.dfgLUT?.value?.dispose();
      });
    },
    [gl, scene],
  );
  return null;
}

/** Steps down to basic detail when this device cannot keep up. */
function Pace({ onSlow }: { onSlow: () => void }) {
  const seen = useRef({ frames: 0, time: 0 });
  useFrame((_, delta) => {
    const s = seen.current;
    // The first frames build shaders, and a long gap means the picture was at rest.
    if ((s.frames += 1) < 12 || delta > 0.5) return;
    s.time += delta;
    if (s.frames === 52 && s.time / 40 > 0.055) onSlow();
  });
  return null;
}

function Camera({ zoom, reset, extent, near }: { zoom: number; reset: number; extent: Extent; near: Vec3 | null }) {
  const [nx, ny, nz] = near ?? [null, 0, 0];
  const { camera, gl, size, invalidate } = useThree();
  const held = useRef<OrbitControls | null>(null);
  // The controls listen for keys on the whole page, so each one made must be let go properly or
  // it keeps the closed bench in memory.
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    const page = gl.domElement.getRootNode();
    const changed = () => invalidate();
    controls.addEventListener('change', changed);
    held.current = controls;
    return () => {
      held.current = null;
      controls.removeEventListener('change', changed);
      // The canvas has left the page by now, and the controls ask it where their key listener is.
      gl.domElement.getRootNode = () => page;
      controls.dispose();
      Reflect.deleteProperty(gl.domElement, 'getRootNode');
    };
  }, [camera, gl, invalidate]);
  useEffect(() => {
    const controls = held.current;
    if (!controls) return;
    const aspect = Math.max(0.5, size.width / size.height);
    // 0.611 is how much height the lens sees at a distance of one.
    const tall = (extent.top + 1.6) / 0.611;
    const wide = (extent.right - extent.left + 1.2) / (0.611 * aspect);
    const distance = (Math.max(5, tall, wide) + 0.6) / zoom;
    const middle = (extent.left + extent.right) / 2;
    const aim = extent.top * 0.46 + 0.1;
    if (nx !== null) {
      const close = Math.max(2.7, 2.5 / Math.min(1, aspect)) / zoom;
      camera.position.set(nx + close * 0.16, ny + close * 0.2, nz + close);
      controls.target.set(nx, ny, nz);
    } else {
      camera.position.set(middle, aim + distance * 0.2, distance);
      controls.target.set(middle, aim, 0);
    }
    Object.assign(controls, {
      enablePan: false,
      enableDamping: false,
      minDistance: 1.6,
      maxDistance: 22,
      minPolarAngle: 0.5,
      maxPolarAngle: 1.52,
      minAzimuthAngle: -1.15,
      maxAzimuthAngle: 1.15,
    });
    controls.update();
    invalidate();
  }, [camera, gl, invalidate, size.width, size.height, zoom, reset, extent, nx, ny, nz]);
  return null;
}

const texture = (width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) paint(context);
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  return made;
};
function useTexture(build: () => CanvasTexture) {
  const [made] = useState(build);
  useEffect(() => () => made.dispose(), [made]);
  return made;
}

function Block({ at, size, colour, rough = 0.6, metal = 0 }: { at: Vec3; size: Vec3; colour: string; rough?: number; metal?: number }) {
  // Things on the far wall would throw long shadows across it and draw the eye.
  return (
    <mesh position={[...at]} castShadow={at[2] > -2} receiveShadow>
      <boxGeometry args={[...size]} />
      <meshStandardMaterial color={colour} roughness={rough} metalness={metal} />
    </mesh>
  );
}

const BOTTLE = [[0, 0], [0.2, 0], [0.22, 0.03], [0.22, 0.5], [0.17, 0.62], [0.08, 0.68], [0.08, 0.78], [0.1, 0.8]].map(([r, y]) => new Vector2(r, y));
/** Stock bottles on the shelf behind: glass, contents and a paper label. Scenery only. */
function Stock({ x, y, colour, tall = 1, amber = false }: { x: number; y: number; colour: string; tall?: number; amber?: boolean }) {
  const [shape] = useState(() => new LatheGeometry(BOTTLE, 28));
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <group position={[x, y, -4.05]} scale={[1, tall, 1]}>
      <mesh geometry={shape} castShadow>
        <meshPhysicalMaterial color={amber ? '#6b3a16' : '#cfe3ea'} roughness={0.08} clearcoat={1} transparent opacity={amber ? 0.93 : 0.45} />
      </mesh>
      {!amber && (
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.195, 0.195, 0.4, 24]} />
          <meshStandardMaterial color={colour} roughness={0.35} />
        </mesh>
      )}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.226, 0.226, 0.2, 24, 1, true, -0.8, 1.6]} />
        <meshStandardMaterial color="#f6f2e6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.84, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.12, 20]} />
        <meshStandardMaterial color="#1e262c" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Walls, window, shelves, sink and furniture. Scenery only: none of it can be used. */
function Room() {
  const sky = useTexture(() =>
    texture(512, 384, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 384);
      g.addColorStop(0, '#9cc9e6');
      g.addColorStop(0.62, '#eef6fa');
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 384);
      // Out of focus, as the eye leaves things beyond the bench.
      c.filter = 'blur(9px)';
      for (const [x, y, w, h, colour] of [[90, 330, 170, 90, '#6f9a6c'], [252, 345, 190, 96, '#56855a'], [430, 325, 170, 104, '#7ba673'], [330, 252, 46, 120, '#4f7d52'], [140, 120, 120, 26, '#ffffff'], [380, 84, 150, 28, '#ffffff']] as const) {
        c.fillStyle = colour;
        c.beginPath();
        c.ellipse(x, y, w, h, 0, 0, 7);
        c.fill();
      }
    }),
  );
  const tiles = useTexture(() => {
    const made = texture(128, 128, (c) => {
      c.fillStyle = '#c9d3d7';
      c.fillRect(0, 0, 128, 128);
      const g = c.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#e9eff1');
      g.addColorStop(1, '#dbe4e7');
      c.fillStyle = g;
      c.fillRect(3, 3, 122, 122);
    });
    made.wrapS = made.wrapT = RepeatWrapping;
    made.repeat.set(40, 4);
    made.anisotropy = 4;
    return made;
  });
  const top = useTexture(() => {
    const made = texture(512, 512, (c) => {
      c.fillStyle = '#4a555d';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = ['#59656d66', '#3c464d77', '#76838b44'][i % 3]!;
        c.fillRect((i * 73 + (i % 7) * 31) % 512, (i * 151 + (i % 11) * 17) % 512, 1 + (i % 3), 1 + (i % 2));
      }
    });
    made.wrapS = made.wrapT = RepeatWrapping;
    made.repeat.set(5, 2);
    made.anisotropy = 8;
    return made;
  });
  return (
    <group>
      <Block at={[0, 4, -4.6]} size={[30, 14, 0.2]} colour="#8d9da6" rough={0.95} />
      <mesh position={[0, 1.5, -4.48]} receiveShadow>
        <planeGeometry args={[30, 3]} />
        <meshPhysicalMaterial map={tiles} color="#aebcc3" roughness={0.3} clearcoat={0.3} />
      </mesh>
      <Block at={[0, 3.03, -4.44]} size={[30, 0.07, 0.1]} colour="#6f808a" />
      <mesh position={[-5.1, 4.9, -4.46]}>
        <planeGeometry args={[3.7, 2.8]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {[6.36, 3.44].map((y) => (
        <Block key={y} at={[-5.1, y, -4.4]} size={[4, 0.14, 0.22]} colour="#eef2f3" />
      ))}
      {[-7, -5.1, -3.2].map((x) => (
        <Block key={x} at={[x, 4.9, -4.4]} size={[0.11, 3, 0.2]} colour="#eef2f3" />
      ))}
      {[3.7, 5.3].map((y) => (
        <Block key={y} at={[5, y, -4.1]} size={[5.4, 0.08, 0.8]} colour="#b98d5b" rough={0.55} />
      ))}
      {[2.55, 7.45].map((x) => (
        <Block key={x} at={[x, 4.7, -4.1]} size={[0.08, 2.6, 0.8]} colour="#a97e4e" rough={0.55} />
      ))}
      {['#e9eef0', '#7fc0e8', '#3f78c8', '#e9eef0', '#e3b43c', '#8cc79a', '#c95b7b', '#e9eef0'].map((colour, i) => (
        <Stock key={i} x={2.95 + i * 0.6} y={3.74} colour={colour} tall={i % 3 === 1 ? 1.22 : 1} amber={i % 4 === 0 || i === 3} />
      ))}
      {['#b9604d', '#4b8a78', '#cfae55', '#5773a8', '#d5dde1', '#7d4f6d'].map((colour, i) => (
        <Block key={colour} at={[2.95 + i * 0.24, 5.78 + (i % 2) * 0.05, -4.15]} size={[0.2, 0.86 + (i % 2) * 0.1, 0.55]} colour={colour} rough={0.85} />
      ))}
      <Stock x={5.2} y={5.34} colour="#cfe3ea" tall={1.3} />
      <Stock x={5.9} y={5.34} colour="#e0e6e8" />
      <Stock x={6.6} y={5.34} colour="#b76b4f" amber />
      {/* bench */}
      <mesh position={[0, -0.13, -0.35]} receiveShadow>
        <boxGeometry args={[13.4, 0.26, 5]} />
        <meshPhysicalMaterial map={top} roughness={0.34} clearcoat={0.55} clearcoatRoughness={0.22} envMapIntensity={0.8} />
      </mesh>
      <Block at={[0, 0.12, -2.79]} size={[13.4, 0.24, 0.12]} colour="#414b52" rough={0.4} />
      <Block at={[0, -1.8, -0.35]} size={[13, 3.1, 4.6]} colour="#c3cbcf" />
      {[-4.9, -1.65, 1.65, 4.9].map((x) => (
        <group key={x}>
          <Block at={[x, -1.3, 1.99]} size={[3, 1.7, 0.08]} colour="#dfe4e6" />
          <Block at={[x, -0.72, 2.06]} size={[0.9, 0.05, 0.06]} colour="#9aa6ad" metal={0.9} rough={0.24} />
        </group>
      ))}
      {[-3, 3].map((x) => (
        <group key={x} position={[x, 0, -2.45]}>
          <Block at={[0, 0.16, 0]} size={[0.14, 0.32, 0.14]} colour="#c6d0d6" metal={0.9} rough={0.2} />
          <Block at={[0, 0.34, 0.12]} size={[0.06, 0.06, 0.32]} colour="#c9a24d" metal={0.9} rough={0.24} />
          <Block at={[0.1, 0.36, 0]} size={[0.14, 0.05, 0.05]} colour="#d0a53f" metal={0.5} />
        </group>
      ))}
      {/* sink with a swan-neck tap */}
      <Block at={[6.1, 0.02, -1.5]} size={[1.1, 0.05, 1.5]} colour="#a8b3b9" metal={0.9} rough={0.3} />
      <Block at={[6.1, 0.03, -1.5]} size={[0.9, 0.05, 1.25]} colour="#2b3338" metal={0.4} />
      <Pipe path={[[6.1, 0, -2.4], [6.1, 1.3, -2.4], [6.1, 1.6, -2.1], [6.1, 1.5, -1.75], [6.1, 1.2, -1.72]]} r={0.05} colour="#c6d0d6" metal />
    </group>
  );
}

function Holder({ item }: { item: BenchItem }) {
  const holder = item.y > 0.1 && item.kind !== 'separating_funnel' ? null : holderOf(item.kind);
  if (!holder || holder === 'block' || Math.abs(item.tilt) > 0.1) return null;
  const half = halfWidth(item.kind);
  return (
    <group position={[item.x, 0, item.z]}>
      {holder === 'rack' ? (
        <>
          <Block at={[0, 0.03, -0.02]} size={[half * 2 + 0.5, 0.06, 0.6]} colour="#c08a4c" />
          <Block at={[-half - 0.1, 0.88, 0]} size={[0.2, 0.08, 0.6]} colour="#c08a4c" />
          <Block at={[half + 0.1, 0.88, 0]} size={[0.2, 0.08, 0.6]} colour="#c08a4c" />
          <Block at={[0, 0.88, -half - 0.08]} size={[half * 2, 0.08, 0.12]} colour="#c08a4c" />
          {[-1, 1].map((s) => (
            <Block key={s} at={[s * (half + 0.18), 0.45, 0]} size={[0.06, 0.86, 0.56]} colour="#a8743a" />
          ))}
        </>
      ) : (
        <>
          <Block at={[-0.1, 0.05, -0.2]} size={[1, 0.1, 0.8]} colour="#2b4050" />
          <Block at={[-0.5, 1.3, -0.35]} size={[0.07, 2.5, 0.07]} colour="#c6d0d6" metal={0.9} rough={0.2} />
          <mesh position={[0, 1.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.27, 0.03, 10, 32]} />
            <meshStandardMaterial color="#8fa0ab" metalness={0.8} roughness={0.3} />
          </mesh>
          <Block at={[-0.36, 1.66, -0.2]} size={[0.3, 0.05, 0.05]} colour="#8fa0ab" metal={0.8} />
        </>
      )}
    </group>
  );
}

/** One wooden stand for the hand tools. */
function ToolStand({ left, right, z, slots }: Stand) {
  return (
    <group position={[0, 0, z]}>
      <Block at={[(left + right) / 2, 0.14, 0]} size={[right - left, 0.28, 0.36]} colour="#b9854a" rough={0.55} />
      {slots.map((x) => (
        <mesh key={x} position={[x, 0.2815, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 24]} />
          <meshStandardMaterial color="#3d2712" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** Keeps the names, which are ordinary page text, below their instruments while the view turns. */
function Names({ items, board }: { items: readonly BenchItem[]; board: { current: HTMLDivElement | null } }) {
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    if (!board.current) return;
    const spans = new Map([...board.current.children].map((el) => [(el as HTMLElement).dataset.name, el as HTMLElement]));
    const seen = items.flatMap((item) => {
      const el = spans.get(item.id);
      if (!el) return [];
      const high = onShelf(item);
      point.set(nameX(item), high ? SHELF.y : 0, item.z + 0.5).project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      const width = el.offsetWidth;
      const visible = point.z < 1 && x > 0 && x < size.width;
      if (!visible) el.style.visibility = 'hidden';
      return visible ? [{ id: item.id, el, y, high, width, x: Math.min(size.width - width / 2 - 3, Math.max(width / 2 + 3, x)) }] : [];
    });
    const rows = labelRows(seen.filter((s) => !s.high), 2);
    const shelfRows = labelRows(seen.filter((s) => s.high), 2);
    const top = Math.min(size.height - 84, Math.max(...seen.filter((s) => !s.high).map((s) => s.y), 0) + 6);
    for (const { id, el, x, y, high, width } of seen) {
      const row = (high ? shelfRows : rows)?.get(id) ?? 0;
      el.style.visibility = rows || el.dataset.hint !== undefined || el.dataset.selected !== undefined ? 'visible' : 'hidden';
      el.style.transform = `translate(${Math.round(x - width / 2)}px, ${Math.round((high ? y + 8 : top) + row * 21)}px)`;
    }
  });
  return null;
}

function Lead({ path, colour }: Wire) {
  return <Pipe path={path} r={0.026} colour={colour} />;
}

function EffectView({ effect }: { effect: Effect }) {
  const { from, to, colour } = effect;
  const path = useMemo<Vec3[]>(
    () => [from, [to[0] + (from[0] - to[0]) * 0.3, from[1] - 0.05, to[2]], [to[0], (from[1] + to[1]) / 2, to[2]], to],
    [from, to],
  );
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    ring.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 7) * 0.05);
  });
  switch (effect.type) {
    case 'stream':
      return (
        <>
          <Pipe path={path} r={0.032} colour={colour} wet />
          <Ripples at={to} radius={0.13} colour="#ffffff" />
          <Travellers from={[to[0], to[1] + 0.02, to[2]]} to={[to[0], to[1] + 0.12, to[2]]} colour={colour} count={6} r={0.012} seconds={0.4} spread={0.07} opacity={0.8} />
        </>
      );
    case 'drops':
      return (
        <>
          <Travellers from={from} to={to} colour={colour} count={3} r={0.03} seconds={0.75} opacity={0.95} />
          <Ripples at={to} radius={0.1} colour="#ffffff" />
        </>
      );
    case 'steam':
      return <Vapour from={from} to={[from[0], from[1] + 1.3, from[2]]} colour={colour} count={16} size={0.42} seconds={2.4} spread={to[0] * 0.5} opacity={0.24} />;
    case 'frost':
      return <Vapour from={from} to={[from[0], from[1] - 0.6, from[2] + 0.15]} colour={colour} count={16} size={0.4} seconds={3} spread={to[0] * 0.7} opacity={0.26} />;
    case 'gas':
      return <Vapour from={from} to={to} colour={colour} count={14} size={0.17} seconds={1.5} spread={0.04} opacity={0.5} />;
    case 'sparks':
      return <Travellers from={from} to={to} colour={colour} count={9} r={0.035} seconds={0.6} opacity={1} />;
    case 'glow':
      return (
        <mesh ref={ring} position={[from[0], from[1] - to[1] + 0.03, from[2]]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[to[0] + 0.16, 0.03, 10, 48]} />
          <meshBasicMaterial color={colour} toneMapped={false} />
        </mesh>
      );
  }
}

function Arrow({ at }: { at: Vec3 }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = at[1] + 0.42 + Math.sin(clock.elapsedTime * 4) * 0.09;
  });
  return (
    <group ref={ref} position={[at[0], at[1] + 0.42, at[2]]}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.14, 0.26, 24]} />
        <meshBasicMaterial color="#ffd44d" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.2, 16]} />
        <meshBasicMaterial color="#ffd44d" toneMapped={false} />
      </mesh>
    </group>
  );
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const webgl = () => {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
};

/** The 3D laboratory: same bench, same movements as 2D. Drag to look round. */
export default function Bench3D({
  frame,
  rest,
  extent,
  hint,
  selected,
  onPick,
  label,
  zoom,
  reset,
  near = null,
  detail = 'high',
  fallback,
}: BenchViewProps & { zoom: number; reset: number; near?: Vec3 | null; detail?: 'high' | 'basic'; fallback: ReactNode }) {
  const [supported] = useState(webgl);
  const [slow, setSlow] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  if (!supported) return <>{fallback}</>;
  // Draw continuously only while something moves; a resting bench costs the device nothing.
  const moving =
    hint !== null ||
    frame.effects.length > 0 ||
    frame.scene.items.some(
      (i) =>
        i.contents.bubbles ||
        i.contents.flame ||
        i.contents.gas ||
        (i.contents.mix && (i.contents.mix.fizz > 0.02 || i.contents.mix.boiling || (i.contents.mix.cloud?.amount ?? 0) > 0.04)) ||
        i.data.display === 'on' ||
        i.kind === 'molecular_kit',
    );
  const named = rest.items.filter((i) => !i.decor && i.label);
  const top = (item: BenchItem): Vec3 =>
    item.path ? item.path[1]! : [item.x, item.y + heightOf(item.kind), item.z];
  return (
    <Guard fallback={fallback}>
      <div className="practical-bench" role="img" aria-label={label}>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ fov: 34, near: 0.1, far: 60 }}
          gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.42 }}
          frameloop={moving ? 'always' : 'demand'}
          onCreated={({ gl }) => {
            gl.domElement.dataset.ready = 'true';
          }}
        >
          <Detail value={slow ? 'basic' : detail}>
          <color attach="background" args={['#8d9da6']} />
          <Studio />
          {moving && !slow && <Pace onSlow={() => setSlow(true)} />}
          <Camera zoom={zoom} reset={reset} extent={extent} near={near} />
          <hemisphereLight args={['#f2f8ff', '#59666e', 0.5]} />
          <directionalLight position={[-6, 9, 5]} intensity={2} color="#fff3df" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-3} shadow-bias={-0.0004} shadow-radius={5} />
          <directionalLight position={[5, 5, 4]} intensity={0.35} color="#d6ecff" />
          <Room />
          {rest.items.map((item) => (
            <Holder key={item.id} item={item} />
          ))}
          {(rest.stands ?? standsOf(rest.items)).map((stand) => (
            <ToolStand key={stand.left} {...stand} />
          ))}
          {rest.shelf && (
            <>
              <Block at={[(rest.shelf.left + rest.shelf.right) / 2, SHELF.y - 0.05, SHELF.z]} size={[rest.shelf.right - rest.shelf.left, 0.1, 0.95]} colour="#b98d5b" rough={0.55} />
              {[rest.shelf.left + 0.1, rest.shelf.right - 0.1].map((x) => (
                <Block key={x} at={[x, SHELF.y / 2 - 0.05, SHELF.z - 0.3]} size={[0.1, SHELF.y - 0.1, 0.12]} colour="#a97e4e" />
              ))}
            </>
          )}
          <Names items={named} board={board} />
          {frame.scene.items.map((item) => {
            const H = heightOf(item.kind);
            const low = item.path ? 1 : item.y;
            return (
              <group
                key={item.id}
                onClick={(event: ThreeEvent<MouseEvent>) => {
                  if (item.decor || event.delta > 6) return;
                  event.stopPropagation();
                  onPick(item.id);
                }}
              >
                {low < 0.9 && !['marked_paper', 'white_tile', 'filter_paper'].includes(item.kind) && <Contact at={[item.x, 0, item.z]} half={halfWidth(item.kind)} strength={0.55 * (1 - Math.max(0, low))} />}
                {item.path && <Pipe path={item.path} />}
                {item.kind !== 'delivery_tube' && (
                  <group position={[item.x, item.y + H / 2, item.z]} rotation={[0, 0, item.tilt]}>
                    <group position={[0, -H / 2, 0]}>
                      <Instrument3D item={item} />
                    </group>
                  </group>
                )}
                {selected === item.id && !item.path && (
                  <mesh position={[item.x, Math.max(0.02, item.y + 0.02), item.z]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[halfWidth(item.kind) + 0.12, 0.022, 8, 48]} />
                    <meshBasicMaterial color="#35b9f1" toneMapped={false} />
                  </mesh>
                )}
                {hint === item.id && <Arrow at={top(item)} />}
              </group>
            );
          })}
          {frame.scene.wires?.map((wire, i) => <Lead key={i} {...wire} />)}
          {frame.effects.map((effect, i) => (
            <EffectView key={`${effect.type}${i}`} effect={effect} />
          ))}
          </Detail>
        </Canvas>
      </div>
      <div ref={board} className="practical-names" aria-hidden="true">
        {named.map((item) => (
          <span key={item.id} data-name={item.id} data-hint={hint === item.id || undefined} data-selected={selected === item.id || undefined}>
            {nameOf(item)}
          </span>
        ))}
      </div>
    </Guard>
  );
}
