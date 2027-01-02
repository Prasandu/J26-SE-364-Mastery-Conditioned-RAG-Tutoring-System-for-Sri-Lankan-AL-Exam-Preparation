import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  TubeGeometry,
  Vector3,
  type Group,
  type Mesh,
} from 'three';
import { COLOURS, WATER, heightOf, type BenchItem, type Vec3 } from './benchModel';
import { Bed, Fire, Fizz, Flakes, lathe, LiquidBody, useDisposed, Vapour, type LiquidLook } from './effects3d';
import { innerBetween, isGlass, profileOf, radiusAt, surfaceOf, type GlassKind, type Point } from './profiles';

/** Bright edges where the glass turns away from the eye, as real glassware shows. */
const RIM = {
  vertexShader:
    'varying vec3 vN;varying vec3 vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader:
    'uniform vec3 tint;uniform float strength;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.4);gl_FragColor=vec4(tint,f*strength);}',
};
/** A flat base lies exactly on the bench; drawn a hair nearer, the two do not flicker. */
const STANDS = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 };
function Glass({ points, tint = '#dff3ff', body = 0.13 }: { points: readonly Point[]; tint?: string; body?: number }) {
  const geometry = useDisposed(useMemo(() => lathe(points), [points]));
  const uniforms = useMemo(() => ({ tint: { value: new Color(tint) }, strength: { value: 0.8 } }), [tint]);
  return (
    <>
      <mesh geometry={geometry} renderOrder={4} castShadow>
        <meshPhysicalMaterial color={tint} transparent opacity={body} roughness={0.02} metalness={0} ior={1.5} specularIntensity={1} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={2.1} side={DoubleSide} depthWrite={false} {...STANDS} />
      </mesh>
      <mesh geometry={geometry} renderOrder={5}>
        <shaderMaterial args={[{ ...RIM, uniforms, transparent: true, depthWrite: false, side: DoubleSide, ...STANDS }]} />
      </mesh>
    </>
  );
}
function Turned({ points, colour, metal = 0, rough = 0.5 }: { points: readonly Point[]; colour: string; metal?: number; rough?: number }) {
  const geometry = useDisposed(useMemo(() => lathe(points), [points]));
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={colour} metalness={metal} roughness={rough} side={DoubleSide} />
    </mesh>
  );
}
function Box({ at, size, colour, metal = 0, rough = 0.5, glow }: { at: Vec3; size: Vec3; colour: string; metal?: number; rough?: number; glow?: string | undefined }) {
  return (
    <mesh position={[...at]} castShadow receiveShadow>
      <boxGeometry args={[...size]} />
      <meshStandardMaterial color={colour} metalness={metal} roughness={rough} emissive={glow ?? '#000000'} emissiveIntensity={glow ? 1.1 : 0} />
    </mesh>
  );
}
function Rod({ at, r, h, colour, metal = 0, rough = 0.35, turn = [0, 0, 0], opacity = 1 }: { at: Vec3; r: number; h: number; colour: string; metal?: number; rough?: number; turn?: Vec3; opacity?: number }) {
  return (
    <mesh position={[...at]} rotation={[...turn]} castShadow>
      <cylinderGeometry args={[r, r, h, 24]} />
      <meshStandardMaterial color={colour} metalness={metal} roughness={rough} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}
function Ball({ at, r, colour, rough = 0.3, metal = 0, glow }: { at: Vec3; r: number; colour: string; rough?: number; metal?: number; glow?: boolean }) {
  return (
    <mesh position={[...at]} castShadow>
      <sphereGeometry args={[r, 28, 20]} />
      <meshStandardMaterial color={colour} roughness={rough} metalness={metal} emissive={glow ? colour : '#000000'} emissiveIntensity={glow ? 0.8 : 0} />
    </mesh>
  );
}
const STEEL = '#c6d0d6';
const DARK = '#2b4050';
const BRASS = '#c9a24d';

export function Pipe({ path, r = 0.055, colour, wet = false, metal = false }: { path: readonly Vec3[]; r?: number; colour?: string; wet?: boolean; metal?: boolean }) {
  const geometry = useDisposed(useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(path.map((p) => new Vector3(...p)), false, 'catmullrom', 0.1), 80, r, 14),
    [path, r],
  ));
  return (
    <mesh geometry={geometry} renderOrder={4} castShadow>
      <meshPhysicalMaterial color={colour ?? '#d6effb'} transparent={!colour || wet} opacity={wet ? 0.82 : colour ? 1 : 0.42} metalness={metal ? 0.95 : 0} roughness={wet || !colour ? 0.05 : metal ? 0.18 : 0.6} clearcoat={!colour || wet ? 1 : 0} depthWrite={Boolean(colour) && !wet} />
    </mesh>
  );
}

/** Small spheres travelling from one point to another again and again. */
export function Travellers({ from, to, colour, count = 8, r = 0.03, seconds = 1.3, spread = 0, opacity = 0.7 }: { from: Vec3; to: Vec3; colour: string; count?: number; r?: number; seconds?: number; spread?: number; opacity?: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((child, i) => {
      const t = (clock.elapsedTime / (seconds * (1 + (i % 3) * 0.14)) + i / count) % 1;
      const angle = i * 2.4;
      const wide = spread * Math.sqrt(((i * 7) % count) / count);
      child.position.set(
        from[0] + (to[0] - from[0]) * t + Math.cos(angle) * wide,
        from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t + Math.sin(angle) * wide,
      );
      child.scale.setScalar(0.5 + Math.sin(Math.PI * t) * 0.6);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} renderOrder={6}>
          <sphereGeometry args={[r * (1 + (i % 3) * 0.3), 12, 10]} />
          <meshStandardMaterial color={colour} transparent opacity={opacity} roughness={0.15} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Grains({ colour, radius, height, count = 60 }: { colour: string; radius: number; height: number; count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const a = i * 2.4;
        const r = radius * Math.sqrt(((i * 37) % count) / count);
        return (
          <mesh key={i} position={[Math.cos(a) * r, height * (1 - r / radius) * (0.5 + (i % 4) / 6), Math.sin(a) * r]}>
            <dodecahedronGeometry args={[0.022 + (i % 3) * 0.009]} />
            <meshStandardMaterial color={colour} roughness={0.9} />
          </mesh>
        );
      })}
    </>
  );
}

/** The inside wall between two heights; two decimals are finer than a pixel and limit new shapes. */
const useWall = (kind: GlassKind, from: number, to: number) => {
  const level = Math.max(from + 0.01, Math.round(to * 100) / 100);
  return [useMemo(() => innerBetween(profileOf(kind), from, level), [kind, from, level]), level] as const;
};
function Liquid({ kind, from, to, look }: { kind: GlassKind; from: number; to: number; look: LiquidLook }) {
  const [wall, top] = useWall(kind, from, to);
  return <LiquidBody wall={wall} top={top} look={look} />;
}
function Settled({ kind, from, height, colour }: { kind: GlassKind; from: number; height: number; colour: string }) {
  const [wall] = useWall(kind, from, from + Math.max(0.02, height));
  return <Bed wall={wall} colour={colour} />;
}
/** Coloured gas standing in the vessel: a faint body with slow curls inside it. */
function Gas({ kind, from, to, colour }: { kind: GlassKind; from: number; to: number; colour: string }) {
  const [wall, top] = useWall(kind, from, to);
  const geometry = useDisposed(useMemo(() => lathe([...wall, [0, top]]), [wall, top]));
  const wide = wall.at(-1)![0];
  return (
    <>
      <mesh geometry={geometry} renderOrder={2}>
        <meshBasicMaterial color={colour} transparent opacity={0.42} side={DoubleSide} depthWrite={false} />
      </mesh>
      <Vapour from={[0, from, 0]} to={[0, to, 0]} colour={colour} count={7} size={wide * 1.5} seconds={5} spread={wide * 0.3} opacity={0.35} />
    </>
  );
}

function Vessel({ item, kind, children }: { item: BenchItem; kind: GlassKind; children?: ReactNode }) {
  const profile = profileOf(kind);
  const c = item.contents;
  const [bottom, top] = profile.liquid;
  const surface = surfaceOf(profile, c.level);
  const wet = c.level > 0.015;
  const middle = bottom + (surface - bottom) * 0.5;
  const inner = (y: number) => Math.max(0.01, radiusAt(profile, y) - profile.wall);
  const amber = kind === 'reagent_bottle';
  const { mix, flow } = c;
  const cloud = mix?.cloud ?? (c.cloudy ? { colour: '#f2f0e2', amount: 0.9 } : null);
  const depth = mix ? mix.depth : c.colour === WATER ? 0 : 0.6;
  const fizz = mix ? mix.fizz : c.bubbles ? 0.45 : 0;
  const line = c.layer ? bottom + (surface - bottom) * (mix?.below ?? 0.5) : bottom;
  const stir = Math.min(1, fizz * 0.7 + (flow ? 0.8 * Math.sin(Math.PI * flow.t) : 0) + (mix?.boiling ? 0.5 : 0));
  const main: LiquidLook = { colour: c.colour, flow, depth, cloud, stir };
  const heap = mix ? mix.bed : c.solid && c.solidForm === 'powder' ? { colour: c.solid, amount: 0.07 } : null;
  const left = mix ? 0.35 + 0.65 * mix.metalLeft : 1;
  return (
    <>
      {wet && c.layer && surface - line > 0.02 && (
        <Liquid kind={kind} from={line} to={surface} look={{ colour: c.layer, depth: mix ? mix.depth : 0.6, cloud: null, stir }} />
      )}
      {wet && <Liquid kind={kind} from={bottom} to={c.layer ? line : surface} look={main} />}
      {wet && cloud && cloud.amount > 0.04 && !c.cloudy && <Flakes radius={inner((bottom + surface) / 2)} from={bottom} to={surface} colour={cloud.colour} amount={cloud.amount} />}
      {c.gas && <Gas kind={kind} from={wet ? surface : bottom} to={top} colour={c.gas} />}
      {c.ring && (
        <mesh position={[0, middle, 0]} renderOrder={3}>
          <cylinderGeometry args={[inner(middle) * 0.99, inner(middle) * 0.99, 0.09, 32]} />
          <meshStandardMaterial color={c.ring} transparent opacity={0.9} />
        </mesh>
      )}
      {heap && <Settled kind={kind} from={bottom} height={Math.min(0.6, heap.amount * (top - bottom))} colour={heap.colour} />}
      {heap && !wet && (
        <group position={[0, bottom + heap.amount * (top - bottom), 0]}>
          <Grains colour={heap.colour} radius={inner(bottom + 0.1) * 0.9} height={inner(bottom + 0.1) * 0.3} />
        </group>
      )}
      {c.solid && c.solidForm === 'metal' && (
        <group position={[0, bottom + profile.height * 0.24 * left, 0]} rotation={[0, 0, 0.06]} scale={[0.6 + 0.4 * left, left, 1]}>
          <Box at={[0, 0, 0]} size={[0.13, profile.height * 0.44, 0.03]} colour={c.solid} metal={0.9} rough={0.24} />
          {c.coating && (
            <group>
              <Box at={[0, -0.05, 0]} size={[0.15, profile.height * 0.34, 0.05]} colour={c.coating} rough={1} />
              {Array.from({ length: 46 }, (_, i) => (
                <mesh key={i} position={[(((i * 31) % 17) / 17 - 0.5) * 0.18, (((i * 13) % 46) / 46 - 0.62) * profile.height * 0.34, (i % 2 ? 0.032 : -0.032) * (1 + (i % 3) * 0.2)]} rotation={[i, i * 2, 0]}>
                  <dodecahedronGeometry args={[0.014 + (i % 4) * 0.005]} />
                  <meshStandardMaterial color={c.coating!} roughness={0.95} metalness={0.15} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}
      {c.mirror && (
        <mesh position={[0, (bottom + surface) / 2 + 0.1, 0]} renderOrder={3}>
          <cylinderGeometry args={[inner(0.5) * 1.03, inner(0.5) * 1.03, surface - bottom, 40, 1, true]} />
          <meshStandardMaterial color="#eef1f3" metalness={1} roughness={0.06} envMapIntensity={2} side={DoubleSide} />
        </mesh>
      )}
      {wet && (fizz > 0.02 || mix?.boiling) && (
        <Fizz radius={inner((bottom + surface) / 2) * 0.9} from={bottom + 0.05} to={surface} strength={Math.max(fizz, mix?.boiling ? 0.55 : 0)} source={c.solid && c.solidForm === 'metal' ? 0.07 : undefined} />
      )}
      {mix?.boiling && <Vapour from={[0, profile.height - 0.05, 0]} to={[0.1, profile.height + 0.9, 0]} colour="#ffffff" count={10} size={0.34} spread={0.07} opacity={0.22} />}
      {kind === 'ice_bath' &&
        Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 2.4) * (0.24 + (i % 4) * 0.17) * 1.04, surface + (i % 3) * 0.03, Math.sin(i * 2.4) * (0.24 + (i % 4) * 0.17) * 1.04]} rotation={[i, i * 2, i * 3]} renderOrder={3}>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshPhysicalMaterial color="#eefaff" transparent opacity={0.72} roughness={0.12} clearcoat={1} />
          </mesh>
        ))}
      <Glass points={profile.outer} {...(amber ? { tint: '#a35a22', body: 0.5 } : {})} />
      <Scale kind={kind} />
      {children}
    </>
  );
}
function Scale({ kind }: { kind: GlassKind }) {
  const profile = profileOf(kind);
  if (!profile.scale) return null;
  const [from, to, count] = profile.scale;
  return (
    <>
      {Array.from({ length: count + 1 }, (_, i) => {
        const y = count ? from + ((to - from) * i) / count : from;
        return (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, count ? 0.9 : 0]} renderOrder={6}>
            <torusGeometry args={[radiusAt(profile, y) + 0.003, 0.004, 5, 24, count ? (i % 5 === 0 ? 1.3 : 0.8) : Math.PI * 2]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
          </mesh>
        );
      })}
    </>
  );
}

const DIRECTIONS: Readonly<Record<string, readonly Vec3[]>> = {
  linear: [[-1, 0, 0], [1, 0, 0]],
  bent: [[-0.79, -0.61, 0], [0.79, -0.61, 0]],
  trigonal_planar: [[0, 1, 0], [-0.87, -0.5, 0], [0.87, -0.5, 0]],
  tetrahedral: [[0, 1, 0], [-0.94, -0.33, 0], [0.47, -0.33, 0.82], [0.47, -0.33, -0.82]],
  trigonal_pyramidal: [[-0.94, -0.33, 0], [0.47, -0.33, 0.82], [0.47, -0.33, -0.82]],
  seesaw: [[0, 1, 0], [0, -1, 0], [-0.5, 0, 0.87], [-0.5, 0, -0.87]],
  t_shaped: [[0, 1, 0], [0, -1, 0], [1, 0, 0]],
  square_planar: [[-1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1]],
  square_pyramidal: [[-1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]],
  octahedral: [[-1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]],
};
function Molecule({ item }: { item: BenchItem }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.45;
  });
  const atoms = (DIRECTIONS[item.data.shape ?? ''] ?? []).slice(0, item.data.bonds ?? 0);
  return (
    <>
      <Rod at={[0, 0.04, 0]} r={0.5} h={0.08} colour={DARK} />
      <Rod at={[0, 0.6, 0]} r={0.03} h={1.1} colour={STEEL} metal={0.8} />
      <group ref={ref} position={[0, 1.4, 0]}>
        <Ball at={[0, 0, 0]} r={0.27} colour="#2f74c9" rough={0.2} />
        {atoms.map((d, i) => (
          <group key={i}>
            <Pipe path={[[0, 0, 0], [d[0] * 0.8, d[1] * 0.8, d[2] * 0.8]]} r={0.045} colour="#dfe7ec" />
            <Ball at={[d[0] * 0.82, d[1] * 0.82, d[2] * 0.82]} r={0.19} colour="#e9534c" rough={0.2} />
          </group>
        ))}
        {Array.from({ length: item.data.lonePairs ?? 0 }, (_, i) => {
          const a = (i * Math.PI * 2) / Math.max(1, item.data.lonePairs ?? 1) + 0.6;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3]} scale={[0.7, 1.2, 0.7]} renderOrder={5}>
              <sphereGeometry args={[0.16, 20, 14]} />
              <meshStandardMaterial color="#ffd970" transparent opacity={0.5} />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

function CathodeTube({ item }: { item: BenchItem }) {
  const { tube, polarity, display, glow = '#4dff86', bend: field = 0 } = item.data;
  const on = display === 'on';
  const bend = tube === 'electric' ? (polarity === 'positive_above' ? 0.42 : -0.42) : field * 0.42;
  const side = tube === 'magnetic' ? 0.4 : 0;
  const points = useMemo<Point[]>(() => [[0, -1.9], [0.24, -1.85], [0.24, 0.4], [0.3, 0.7], [0.55, 1.4], [0.57, 1.75], [0.4, 1.92], [0, 1.95]], []);
  const beam = useMemo<Vec3[]>(() => [[-1.75, 0, 0], [-0.4, 0, 0], [0.6, bend * 0.24 + 0.0001, side * 0.3], [1.8, bend, side]], [bend, side]);
  const wheel = useRef<Group>(null);
  useFrame((_, delta) => {
    if (on && wheel.current) wheel.current.rotation.z += delta * 5;
  });
  return (
    <group position={[0, 1.1, 0]}>
      {[-1.3, 1.3].map((x) => (
        <Box key={x} at={[x, -0.72, 0]} size={[0.22, 0.78, 0.5]} colour={DARK} />
      ))}
      <group rotation={[0, 0, -Math.PI / 2]}>
        <Glass points={points} tint="#bfe3d8" body={0.16} />
      </group>
      <mesh position={[1.86, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.45, 40]} />
        <meshStandardMaterial color={on ? glow : '#4d6b62'} emissive={on ? glow : '#000000'} emissiveIntensity={0.7} side={DoubleSide} />
      </mesh>
      <Rod at={[-1.75, 0, 0]} r={0.15} h={0.04} turn={[0, 0, Math.PI / 2]} colour={STEEL} metal={0.9} />
      <Rod at={[-1.2, 0, 0]} r={0.2} h={0.03} turn={[0, 0, Math.PI / 2]} colour={STEEL} metal={0.9} />
      {tube === 'electric' && [0.19, -0.19].map((y) => <Box key={y} at={[0, y, 0]} size={[1, 0.03, 0.3]} colour={y > 0 === (polarity === 'positive_above') ? '#d3433f' : '#2d3e4a'} metal={0.6} />)}
      {tube === 'magnetic' && (
        <>
          <Box at={[0, 0, -0.42]} size={[0.6, 0.3, 0.22]} colour="#d3433f" />
          <Box at={[0, 0, 0.42]} size={[0.6, 0.3, 0.22]} colour="#3a6ccf" />
        </>
      )}
      {tube === 'cross' && (
        <>
          <Box at={[0.9, 0, 0]} size={[0.04, 0.44, 0.12]} colour={STEEL} metal={0.9} />
          <Box at={[0.9, 0, 0]} size={[0.04, 0.12, 0.44]} colour={STEEL} metal={0.9} />
          {on && <Box at={[1.84, 0, 0]} size={[0.02, 0.6, 0.16]} colour="#0c1d14" />}
          {on && <Box at={[1.84, 0, 0]} size={[0.02, 0.16, 0.6]} colour="#0c1d14" />}
        </>
      )}
      {tube === 'paddle' && (
        <group ref={wheel} position={[0.1, 0, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
              <boxGeometry args={[0.03, 0.4, 0.22]} />
              <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
        </group>
      )}
      {on && (
        <>
          <Beam path={beam} r={0.03} opacity={0.95} colour="#dcffe6" />
          <Beam path={beam} r={0.09} opacity={0.3} colour={glow} />
          <Vapour from={[-1.2, 0, 0]} to={[1.7, bend * 0.9, side]} colour={glow} count={14} size={0.34} seconds={3} spread={0.05} opacity={0.3} />
          <pointLight position={[1, 0, 0.4]} color={glow} intensity={4} distance={4} />
        </>
      )}
    </group>
  );
}
function Beam({ path, r, opacity, colour }: { path: readonly Vec3[]; r: number; opacity: number; colour: string }) {
  const geometry = useDisposed(useMemo(() => new TubeGeometry(new CatmullRomCurve3(path.map((p) => new Vector3(...p))), 40, r, 10), [path, r]));
  return (
    <mesh geometry={geometry} renderOrder={6}>
      <meshBasicMaterial color={colour} transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}

const BASE: readonly Point[] = [[0, 0], [0.34, 0], [0.34, 0.05], [0.22, 0.12], [0.09, 0.16], [0.09, 0.95], [0.12, 0.95], [0.12, 1.05]];

export function Instrument3D({ item }: { item: BenchItem }) {
  const { kind, contents: c, data } = item;
  const H = heightOf(kind);
  const hand = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (hand.current) hand.current.rotation.z = -clock.elapsedTime * 0.8;
  });
  if (isGlass(kind)) {
    switch (kind) {
      case 'mortar':
        return (
          <>
            <Turned points={[...profileOf(kind).outer, [0.53, 0.5], [0.38, 0.22], [0.2, 0.13], [0, 0.11]]} colour="#f4f1ea" rough={0.35} />
            {c.solid && <group position={[0, 0.2, 0]}><Grains colour={c.solid} radius={0.34} height={0.16} count={80} /></group>}
            <Rod at={[0.3, 0.65, 0]} r={0.075} h={1} turn={[0, 0, -0.6]} colour="#f4f1ea" />
          </>
        );
      case 'crucible':
        return (
          <>
            <Turned points={profileOf(kind).outer} colour="#f3efe6" rough={0.6} />
            <Turned points={[[0.4, 0.46], [0.38, 0.5], [0.06, 0.56], [0.06, 0.62], [0, 0.63]]} colour="#f8f5ee" rough={0.6} />
          </>
        );
      case 'calorimeter':
        return (
          <>
            <Turned points={[[0, 0], [0.62, 0], [0.7, 1.14], [0.62, 1.14]]} colour="#eef1ef" rough={0.95} />
            <Turned points={[[0.72, 1.14], [0.72, 1.22], [0.05, 1.22], [0.05, 1.14]]} colour="#dfe5e3" rough={0.9} />
          </>
        );
      case 'dropper':
        return (
          <Vessel item={item} kind={kind}>
            <Turned points={[[0.08, 0.84], [0.13, 0.95], [0.12, 1.06], [0.05, 1.16], [0, 1.16]]} colour="#b8452f" rough={0.55} />
          </Vessel>
        );
      case 'pipette':
        return (
          <Vessel item={item} kind={kind}>
            <Ball at={[0, 2.5, 0]} r={0.15} colour="#c7543a" rough={0.5} />
          </Vessel>
        );
      case 'burette':
      case 'separating_funnel':
        return (
          <Vessel item={item} kind={kind}>
            <Rod at={[0, kind === 'burette' ? 0.41 : 0.52, 0]} r={0.035} h={0.34} turn={[0, 0, Math.PI / 2]} colour="#2d6f96" />
            <Box at={[0.18, kind === 'burette' ? 0.41 : 0.52, 0]} size={[0.05, 0.16, 0.06]} colour="#2d6f96" />
            {kind === 'separating_funnel' && <Rod at={[0, 2.24, 0]} r={0.14} h={0.14} colour="#3d7fa6" />}
          </Vessel>
        );
      case 'volumetric_flask':
        return (
          <Vessel item={item} kind={kind}>
            {data.tag && (
              <mesh position={[0, 0.47, 0]} rotation={[0, -0.6, 0]} renderOrder={6}>
                <cylinderGeometry args={[0.47, 0.47, 0.3, 24, 1, true, 0, 1.2]} />
                <meshStandardMaterial color="#fffdf4" side={DoubleSide} />
              </mesh>
            )}
          </Vessel>
        );
      case 'reagent_bottle':
        return (
          <Vessel item={item} kind={kind}>
            {Math.abs(item.tilt) < 0.4 && <Rod at={[0, 1.2, 0]} r={0.22} h={0.16} colour="#1f2d37" />}
            <mesh position={[0, 0.45, 0]} rotation={[0, -0.75, 0]} renderOrder={6}>
              <cylinderGeometry args={[0.386, 0.386, 0.36, 24, 1, true, 0, 1.5]} />
              <meshStandardMaterial color="#fbf9f1" side={DoubleSide} />
            </mesh>
          </Vessel>
        );
      case 'stoppered_bottle':
        return (
          <Vessel item={item} kind={kind}>
            {Math.abs(item.tilt) < 0.4 && <Glass points={[[0, 1.2], [0.14, 1.2], [0.2, 1.42], [0, 1.45]]} body={0.3} />}
          </Vessel>
        );
      case 'water_bath':
        return (
          <Vessel item={item} kind={kind}>
            <Rod at={[0, 0.07, 0]} r={1.06} h={0.14} colour={DARK} />
            <Ball at={[0.6, 0.07, 0.88]} r={0.05} colour="#ff7b54" glow />
          </Vessel>
        );
      case 'filter_flask':
        return (
          <Vessel item={item} kind={kind}>
            <Rod at={[0.34, 0.95, 0]} r={0.05} h={0.36} turn={[0, 0, Math.PI / 2]} colour="#dff1fa" opacity={0.6} />
            <Turned points={[[0.1, 1.2], [0.17, 1.34], [0.42, 1.38], [0.42, 1.74], [0.38, 1.74], [0.38, 1.44], [0, 1.44]]} colour="#f4f1ea" />
          </Vessel>
        );
      case 'evaporating_dish':
        return (
          <>
            <Turned points={[...profileOf(kind).outer, [0.49, 0.32], [0.3, 0.12], [0.16, 0.05], [0, 0.05]]} colour="#f5f2ec" rough={0.5} />
            {c.level > 0.05 && <Rod at={[0, 0.24, 0]} r={0.4} h={0.012} colour={c.cloudy ? '#f4f3ea' : c.colour} />}
            {c.solid && <group position={[0, 0.12, 0]}><Grains colour={c.solid} radius={0.28} height={0.12} count={60} /></group>}
          </>
        );
      default:
        return <Vessel item={item} kind={kind} />;
    }
  }
  switch (kind) {
    case 'glass_rod':
      return <Rod at={[0, H / 2, 0]} r={0.035} h={H} colour="#dff2fb" opacity={0.65} rough={0.05} />;
    case 'thermometer':
      return (
        <>
          <Rod at={[0, H / 2, 0]} r={0.05} h={H} colour="#f2fafd" opacity={0.5} rough={0.05} />
          <Ball at={[0, 0.07, 0]} r={0.07} colour="#d3303a" />
          <Rod at={[0, H * 0.28, 0]} r={0.016} h={H * 0.5} colour="#d3303a" />
        </>
      );
    case 'burner':
      return (
        <>
          <Turned points={BASE} colour={STEEL} metal={0.85} rough={0.28} />
          <Rod at={[0, 0.27, 0]} r={0.13} h={0.14} colour={BRASS} metal={0.85} />
          <Pipe path={[[0.1, 0.14, 0], [0.5, 0.08, 0.2], [0.8, 0.05, -0.5], [1, 0.05, -1.4]]} r={0.045} colour="#b5522e" />
          {c.flame && <Fire colour={c.flame} y={H} size={item.y < 0 ? 0.6 : 0.5} />}
        </>
      );
    case 'tripod':
      return (
        <>
          <mesh position={[0, H - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.52, 0.035, 10, 40]} />
            <meshStandardMaterial color="#5d6e79" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, H - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.9, 0.9, 12, 12]} />
            <meshStandardMaterial color="#d8d2c4" wireframe />
          </mesh>
          {[0.5, 2.6, 4.7].map((a) => (
            <Rod key={a} at={[Math.cos(a) * 0.56, H / 2, Math.sin(a) * 0.56]} r={0.03} h={H} colour="#5d6e79" metal={0.7} />
          ))}
        </>
      );
    case 'retort_stand':
      return (
        <>
          <Box at={[0.45, 0.06, 0.1]} size={[1.5, 0.12, 0.85]} colour={DARK} metal={0.3} />
          <Rod at={[0, H / 2, 0]} r={0.045} h={H} colour={STEEL} metal={0.9} rough={0.2} />
          <Box at={[0, item.grip?.[1] ?? 3.1, 0]} size={[0.18, 0.2, 0.18]} colour="#3f5a6c" metal={0.5} />
          {item.grip ? (
            <>
              <Pipe path={[[0, item.grip[1], 0], [item.grip[0] * 0.5, item.grip[1], 0.04], [item.grip[0], item.grip[1], 0.12]]} r={0.04} colour="#8fa0ab" />
              <group position={[item.grip[0], item.grip[1], 0.45]} rotation={[0, 0, item.grip[2]]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.31, 0.04, 10, 36]} />
                  <meshStandardMaterial color="#3f5a6c" metalness={0.5} roughness={0.4} />
                </mesh>
              </group>
            </>
          ) : (
            <Pipe path={[[0, 3.1, 0], [0.5, 3.1, 0.24], [0.84, 3.1, 0.42]]} r={0.04} colour="#8fa0ab" />
          )}
        </>
      );
    case 'stopwatch':
      return (
        <group position={[0, H / 2, 0]} rotation={[-0.15, 0, 0]}>
          <Rod at={[0, 0, 0]} r={0.4} h={0.14} turn={[Math.PI / 2, 0, 0]} colour={STEEL} metal={0.9} rough={0.2} />
          <Rod at={[0, 0.01, 0.06]} r={0.34} h={0.05} turn={[Math.PI / 2, 0, 0]} colour="#fbfdfe" />
          <Rod at={[0, 0.45, 0]} r={0.06} h={0.1} colour={STEEL} metal={0.9} />
          <mesh ref={hand} position={[0, 0, 0.1]}>
            <boxGeometry args={[0.02, 0.5, 0.01]} />
            <meshBasicMaterial color="#d3303a" />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} position={[Math.sin((i * Math.PI) / 6) * 0.29, Math.cos((i * Math.PI) / 6) * 0.29, 0.09]}>
              <boxGeometry args={[0.022, 0.022, 0.01]} />
              <meshBasicMaterial color="#27404f" />
            </mesh>
          ))}
        </group>
      );
    case 'balance':
      return (
        <>
          <Box at={[0, 0.14, 0]} size={[1.5, 0.28, 1.15]} colour="#e9eff2" rough={0.35} />
          <Box at={[0, 0.15, 0.58]} size={[0.8, 0.17, 0.02]} colour="#12303d" glow={c.on ? '#2aa867' : undefined} />
          <Rod at={[0, 0.32, -0.05]} r={0.5} h={0.04} colour={STEEL} metal={0.95} rough={0.12} />
        </>
      );
    case 'power_supply':
      return (
        <>
          <Box at={[0, H / 2, 0]} size={[1.36, H, 0.8]} colour="#dfe7eb" rough={0.4} />
          <Box at={[-0.2, H * 0.7, 0.41]} size={[0.66, 0.28, 0.02]} colour="#12303d" glow={c.on ? '#35c77d' : undefined} />
          <Rod at={[0.42, H * 0.7, 0.44]} r={0.12} h={0.1} turn={[Math.PI / 2, 0, 0]} colour="#35505f" />
          <Ball at={[-0.3, 0.24, 0.42]} r={0.07} colour="#d3303a" />
          <Ball at={[0.02, 0.24, 0.42]} r={0.07} colour="#1d2a33" />
          <Ball at={[0.42, 0.24, 0.41]} r={0.05} colour={c.on ? '#6dff9c' : '#6f8089'} glow={c.on} />
        </>
      );
    case 'electrode':
      return (
        <>
          <Box at={[0, H - 0.1, 0]} size={[0.8, 0.1, 0.18]} colour="#3f5a6c" />
          <Rod at={[-0.2, H / 2, 0]} r={0.045} h={H - 0.1} colour="#e6ebee" metal={0.95} rough={0.15} />
          <Rod at={[0.2, H / 2, 0]} r={0.045} h={H - 0.1} colour="#9ca8b0" metal={0.9} />
          {c.coating && <Rod at={[-0.2, H * 0.24, 0]} r={0.07} h={H * 0.4} colour={c.coating} rough={1} />}
        </>
      );
    case 'condenser':
      return (
        <>
          <Glass points={[[0.08, 0], [0.08, H]]} body={0.24} />
          <Glass points={[[0.08, 0.3], [0.2, 0.42], [0.24, 0.55], [0.24, H - 0.55], [0.2, H - 0.42], [0.08, H - 0.3]]} tint="#a9dcf6" body={0.3} />
          <Rod at={[0.32, 0.62, 0]} r={0.05} h={0.24} turn={[0, 0, Math.PI / 2]} colour="#a9dcf6" opacity={0.7} />
          <Rod at={[0.32, H - 0.62, 0]} r={0.05} h={0.24} turn={[0, 0, Math.PI / 2]} colour="#a9dcf6" opacity={0.7} />
        </>
      );
    case 'marked_paper':
      return (
        <>
          <Rod at={[0, 0.012, 0]} r={0.8} h={0.02} colour="#fbfbf6" rough={0.9} />
          {[0.7, -0.7].map((a) => (
            <mesh key={a} position={[0, 0.03, 0]} rotation={[0, a, 0]}>
              <boxGeometry args={[0.55, 0.01, 0.07]} />
              <meshStandardMaterial color="#1c2b35" />
            </mesh>
          ))}
        </>
      );
    case 'colour_chart':
      return (
        <group position={[0, H / 2, 0]} rotation={[-0.2, 0, 0]}>
          <Box at={[0, 0, 0]} size={[1.64, H - 0.1, 0.05]} colour="#fdfdfb" />
          {[COLOURS.red, COLOURS.orange, COLOURS.yellow, COLOURS.green, COLOURS.blue, COLOURS.purple].map((colour, i) => (
            <Box key={colour} at={[-0.62 + i * 0.245, 0.1, 0.03]} size={[0.22, 0.6, 0.02]} colour={colour} />
          ))}
        </group>
      );
    case 'barometer':
      return (
        <>
          <Box at={[0, H / 2, 0]} size={[0.62, H, 0.16]} colour="#b97f42" rough={0.6} />
          <Rod at={[0, H * 0.62, 0.1]} r={0.24} h={0.06} turn={[Math.PI / 2, 0, 0]} colour={BRASS} metal={0.9} />
          <Rod at={[0, H * 0.62, 0.12]} r={0.21} h={0.05} turn={[Math.PI / 2, 0, 0]} colour="#fdfcf6" />
          <Box at={[0.05, H * 0.66, 0.16]} size={[0.02, 0.18, 0.01]} colour="#27404f" />
        </>
      );
    case 'wire_loop':
      return (
        <>
          <Rod at={[0, H * 0.76, 0]} r={0.055} h={H * 0.48} colour="#b97f42" />
          <Rod at={[0, H * 0.32, 0]} r={0.013} h={H * 0.44} colour={STEEL} metal={0.95} />
          <mesh position={[0, 0.07, 0]}>
            <torusGeometry args={[0.055, 0.012, 8, 24]} />
            <meshStandardMaterial color={STEEL} metalness={0.95} roughness={0.2} />
          </mesh>
        </>
      );
    case 'cobalt_glass':
      return (
        <>
          <Box at={[0, 0.06, 0]} size={[0.5, 0.12, 0.2]} colour="#b97f42" />
          <mesh position={[0, H / 2 + 0.06, 0]} renderOrder={4}>
            <boxGeometry args={[0.6, H - 0.12, 0.05]} />
            <meshPhysicalMaterial color="#2946c4" transparent opacity={0.68} roughness={0.05} clearcoat={1} />
          </mesh>
        </>
      );
    case 'weights':
      return (
        <>
          <Box at={[0, 0.06, 0]} size={[0.96, 0.12, 0.45]} colour="#b97f42" />
          {[[-0.3, 0.13, 0.36], [0.03, 0.1, 0.27], [0.3, 0.075, 0.2]].map(([x, r, h]) => (
            <group key={x!}>
              <Rod at={[x!, 0.12 + h! / 2, 0]} r={r!} h={h!} colour={BRASS} metal={0.9} rough={0.2} />
              <Ball at={[x!, 0.17 + h!, 0]} r={0.05} colour={BRASS} metal={0.9} />
            </group>
          ))}
        </>
      );
    case 'test_strip':
      return (
        <>
          <Box at={[0, H / 2, 0]} size={[0.2, H, 0.02]} colour="#fbf9f1" />
          <Box at={[0, H * 0.22, 0.004]} size={[0.204, H * 0.44, 0.024]} colour={data.strip ?? COLOURS.red} />
        </>
      );
    case 'beam_balance': {
      const lean = (data.tilt ?? 0) * 0.08;
      return (
        <>
          <Box at={[0, 0.07, 0]} size={[1.3, 0.14, 0.7]} colour={DARK} />
          <Rod at={[0, H / 2, 0]} r={0.055} h={H - 0.1} colour={STEEL} metal={0.9} />
          <group position={[0, H - 0.12, 0]} rotation={[0, 0, lean]}>
            {[-0.12, 0, 0.12, 0.24].map((z, i) => (
              <group key={z}>
                <Box at={[0, 0, z]} size={[2.4, 0.05, 0.04]} colour={BRASS} metal={0.85} />
                <Box at={[0.3 + i * 0.2, 0.03, z]} size={[0.1, 0.14, 0.08]} colour="#2d6f96" />
              </group>
            ))}
            <Rod at={[-1.05, -0.4, 0.06]} r={0.012} h={0.8} colour={STEEL} metal={0.9} />
            <Rod at={[-1.05, -0.8, 0.06]} r={0.38} h={0.04} colour={STEEL} metal={0.9} rough={0.15} />
            {data.bonds ? <Rod at={[-1.05, -0.62, 0.06]} r={0.13} h={0.32} colour={BRASS} metal={0.9} /> : null}
          </group>
        </>
      );
    }
    case 'molecular_kit':
      return <Molecule item={item} />;
    case 'cathode_tube':
      return <CathodeTube item={item} />;
    case 'induction_coil':
      return (
        <>
          <Box at={[0, 0.07, 0]} size={[1.32, 0.14, 0.8]} colour="#a8743a" />
          <Rod at={[0, 0.44, 0]} r={0.27} h={0.68} turn={[0, 0, Math.PI / 2]} colour="#8c3f20" rough={0.7} />
          {Array.from({ length: 11 }, (_, i) => (
            <mesh key={i} position={[-0.3 + i * 0.06, 0.44, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.272, 0.012, 8, 36]} />
              <meshStandardMaterial color="#d98d5f" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
          {[-0.38, 0.38].map((x) => (
            <Box key={x} at={[x, 0.44, 0]} size={[0.07, 0.66, 0.66]} colour="#232f38" rough={0.4} />
          ))}
          {[-0.44, 0.44].map((x) => (
            <group key={x}>
              <Rod at={[x, 0.86, 0]} r={0.028} h={0.26} colour={BRASS} metal={0.9} />
              <Ball at={[x, 1, 0]} r={0.06} colour={BRASS} metal={0.9} />
              <Rod at={[x * 0.62, 1, 0]} r={0.016} h={0.34} turn={[0, 0, Math.PI / 2]} colour={STEEL} metal={0.9} />
            </group>
          ))}
          {c.on && (
            <>
              <Ball at={[0, 1, 0]} r={0.05} colour="#9fe3ff" glow />
              <pointLight position={[0, 1.05, 0.15]} color="#8fd8ff" intensity={1.4} distance={1.6} />
            </>
          )}
          <Box at={[-0.58, 0.3, 0.1]} size={[0.03, 0.32, 0.16]} colour={STEEL} metal={0.9} />
          <Ball at={[-0.52, 0.2, 0.3]} r={0.05} colour={BRASS} metal={0.9} />
        </>
      );
    case 'switch':
      return (
        <>
          <Box at={[0, 0.06, 0]} size={[0.7, 0.12, 0.36]} colour="#f2f4f1" />
          {[-0.24, 0.24].map((x) => (
            <Box key={x} at={[x, 0.17, 0]} size={[0.08, 0.12, 0.12]} colour={BRASS} metal={0.9} />
          ))}
          <group position={[-0.24, 0.2, 0]} rotation={[0, 0, c.on ? 0 : 0.7]}>
            <Box at={[0.26, 0, 0]} size={[0.54, 0.04, 0.06]} colour={STEEL} metal={0.95} rough={0.15} />
            <Ball at={[0.56, 0.02, 0]} r={0.065} colour="#1d2a33" />
          </group>
        </>
      );
    case 'magnet':
      return (
        <>
          <Box at={[-0.27, 0.15, 0]} size={[0.54, 0.28, 0.26]} colour="#d3303a" rough={0.35} />
          <Box at={[0.27, 0.15, 0]} size={[0.54, 0.28, 0.26]} colour="#2f63c4" rough={0.35} />
        </>
      );
    case 'metal_plate':
      return (
        <>
          <Box at={[0, 0.05, 0]} size={[0.5, 0.1, 0.3]} colour={DARK} />
          <Box at={[0, 0.54, 0]} size={[0.9, 0.9, 0.035]} colour="#c77b4a" metal={0.85} rough={0.28} />
          <Ball at={[0.38, 0.92, 0.03]} r={0.04} colour={BRASS} metal={0.9} />
        </>
      );
    case 'white_tile':
      return <Box at={[0, 0.025, 0]} size={[1.1, 0.05, 0.9]} colour="#fdfefe" rough={0.12} />;
    case 'spatula':
      return (
        <>
          <Box at={[0, H * 0.52, 0]} size={[0.06, H * 0.7, 0.02]} colour={STEEL} metal={0.95} rough={0.2} />
          <Box at={[0, 0.13, 0]} size={[0.15, 0.26, 0.02]} colour={STEEL} metal={0.95} rough={0.2} />
          <Box at={[0, H - 0.11, 0]} size={[0.1, 0.22, 0.02]} colour={STEEL} metal={0.95} rough={0.2} />
        </>
      );
    case 'tongs':
      return (
        <>
          <Pipe path={[[-0.14, H, 0], [0.06, H * 0.64, 0], [-0.03, H * 0.45, 0], [-0.1, 0.2, 0], [-0.03, 0.02, 0]]} r={0.026} colour="#98a6af" />
          <Pipe path={[[0.14, H, 0], [-0.06, H * 0.64, 0.03], [0.03, H * 0.45, 0.03], [0.1, 0.2, 0], [0.03, 0.02, 0]]} r={0.026} colour="#98a6af" />
          <Ball at={[0, H * 0.55, 0.02]} r={0.045} colour={STEEL} metal={0.9} />
        </>
      );
    case 'tube_holder':
      return (
        <>
          <Rod at={[0, H * 0.72, 0]} r={0.055} h={H * 0.56} colour="#b97f42" />
          <Pipe path={[[0, H * 0.45, 0], [0, 0.32, 0], [-0.15, 0.2, 0], [-0.1, 0.06, 0], [0, 0, 0]]} r={0.02} colour="#98a6af" />
          <Pipe path={[[0, H * 0.45, 0], [0, 0.32, 0], [0.15, 0.2, 0], [0.1, 0.06, 0], [0, 0, 0]]} r={0.02} colour="#98a6af" />
        </>
      );
    case 'clay_triangle':
      return (
        <>
          {[0, 1, 2].map((i) => {
            const a = (i * Math.PI * 2) / 3;
            return <Rod key={i} at={[Math.sin(a) * 0.2, 0.04, Math.cos(a) * 0.2]} r={0.045} h={0.56} turn={[0, a, Math.PI / 2]} colour="#efe3cd" rough={0.9} />;
          })}
        </>
      );
    case 'hot_plate':
      return (
        <>
          <Box at={[0, 0.15, 0]} size={[1.36, 0.3, 1.1]} colour="#e6edf0" rough={0.4} />
          <Box at={[0, 0.36, -0.03]} size={[1.22, 0.1, 0.98]} colour="#33454f" rough={0.5} />
          {[-0.3, 0.3].map((x) => (
            <Rod key={x} at={[x, 0.14, 0.57]} r={0.09} h={0.06} turn={[Math.PI / 2, 0, 0]} colour="#35505f" />
          ))}
          <Ball at={[0, 0.14, 0.55]} r={0.035} colour={c.on ? '#ff7b54' : '#9aa9b2'} glow={c.on} />
        </>
      );
    case 'filter_paper':
      return <Rod at={[0, 0.012, 0]} r={0.37} h={0.014} colour="#fdfcf7" rough={1} />;
    case 'wash_bottle':
      return (
        <>
          <Turned points={[[0, 0], [0.34, 0], [0.36, 0.06], [0.36, 0.8], [0.3, 0.98], [0.15, 1.06]]} colour="#eef5f8" rough={0.35} />
          <Rod at={[0, 1.12, 0]} r={0.16} h={0.16} colour="#3d7fa6" />
          <Pipe path={[[0, 1.15, 0], [0, 1.38, 0], [0.08, 1.46, 0], [0.36, 1.28, 0]]} r={0.028} colour="#dbeaf1" />
        </>
      );
    case 'weighing_boat':
      return (
        <>
          <Turned points={[[0, 0], [0.24, 0], [0.36, 0.14], [0.33, 0.14], [0.22, 0.025], [0, 0.025]]} colour="#fbfdfe" rough={0.3} />
          {c.solid && <group position={[0, 0.03, 0]}><Grains colour={c.solid} radius={0.2} height={0.08} count={40} /></group>}
        </>
      );
    case 'gas_syringe':
      return (
        <>
          <Rod at={[-0.1, 0.26, 0]} r={0.17} h={1.1} turn={[0, 0, Math.PI / 2]} colour="#dff2fb" opacity={0.4} rough={0.05} />
          <Rod at={[0.42, 0.26, 0]} r={0.135} h={0.78} turn={[0, 0, Math.PI / 2]} colour="#cfe0e8" opacity={0.7} rough={0.1} />
          <Rod at={[0.83, 0.26, 0]} r={0.2} h={0.05} turn={[0, 0, Math.PI / 2]} colour="#9fb4c0" />
          <Rod at={[-0.75, 0.26, 0]} r={0.03} h={0.24} turn={[0, 0, Math.PI / 2]} colour="#dff2fb" opacity={0.7} />
          {[-0.5, 0.26].map((x) => (
            <Box key={x} at={[x, 0.05, 0]} size={[0.1, 0.1, 0.34]} colour={DARK} />
          ))}
        </>
      );
    case 'stopper':
      return <Turned points={[[0, 0], [0.13, 0], [0.19, 0.32], [0.04, 0.32], [0.04, 0.2], [0, 0.2]]} colour="#a4552f" rough={0.85} />;
    case 'voltmeter':
    case 'ph_meter': {
      const ph = kind === 'ph_meter';
      const tall = ph ? 1 : H;
      return (
        <>
          <Box at={[0, tall / 2, 0]} size={[0.78, tall, 0.28]} colour={ph ? '#dfe7eb' : '#f2b632'} rough={0.45} />
          <Box at={[0, tall * 0.76, 0.145]} size={[0.6, tall * 0.28, 0.02]} colour="#cfe0c8" glow="#3c5a3a" />
          <Rod at={[0, tall * 0.36, 0.15]} r={0.12} h={0.05} turn={[Math.PI / 2, 0, 0]} colour="#27404f" />
          {ph && (
            <>
              <Pipe path={[[0.3, 0.98, 0], [0.5, 1.22, 0], [0.64, 1, 0], [0.6, 0.6, 0]]} r={0.022} colour="#27404f" />
              <Rod at={[0.6, 0.32, 0]} r={0.045} h={0.6} colour="#dff2fb" opacity={0.75} />
            </>
          )}
        </>
      );
    }
    default:
      return null;
  }
}
