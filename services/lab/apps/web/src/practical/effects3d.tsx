/**
 * Moving matter for the 3D laboratory: liquids, precipitates, bubbles, vapour, flames.
 * Everything is procedural (shaders and instanced shapes), sized by the contents the engine
 * reported. Positions come from fixed sequences, so the same state always looks the same.
 */
import { useFrame } from '@react-three/fiber';
import { createContext, use, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  FrontSide,
  LatheGeometry,
  Object3D,
  Vector2,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import type { Vec3 } from './benchModel';
import type { Point } from './profiles';

/** High detail bends light through liquids; basic detail suits older phones and laptops. */
export const Detail = createContext<'high' | 'basic'>('high');
export const useDetail = () => use(Detail);

/** Frees the graphics memory of a shape when it is replaced or removed. */
export function useDisposed<T extends BufferGeometry>(geometry: T): T {
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}
export const lathe = (points: readonly Point[], segments = 48) =>
  new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments);

/** An even-looking but fixed scatter: value 0–1 for item i on channel k. */
const scatter = (i: number, k: number) => {
  const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const NOISE = `
float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+3.)*.3+n3(p*4.3+7.)*.15;}`;

const liquidUniforms = () => ({
  uOld: { value: new Color() },
  uMix: { value: 1 },
  uTime: { value: 0 },
  uStir: { value: 0 },
  uCloud: { value: new Color() },
  uFog: { value: 0 },
  uTop: { value: 1 },
  uDeep: { value: 1 },
  uBody: { value: 0 },
});
type LiquidUniforms = ReturnType<typeof liquidUniforms>;
const patchLiquid = (uniforms: LiquidUniforms) => (shader: WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = `varying vec3 vIn;uniform float uTime;uniform float uStir;uniform float uTop;\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    vIn=position;
    float atTop=smoothstep(uTop-.03,uTop-.004,position.y);
    transformed.y+=atTop*uStir*.022*(sin(position.x*13.+uTime*9.)+sin(position.z*11.-uTime*7.));`,
  );
  shader.fragmentShader = `varying vec3 vIn;uniform vec3 uOld;uniform float uMix;uniform float uTime;uniform vec3 uCloud;uniform float uFog;uniform float uTop;uniform float uDeep;uniform float uBody;${NOISE}\n${shader.fragmentShader}`
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float down=clamp((uTop-vIn.y)/max(.05,uDeep),0.,1.);
      float plume=fb(vec3(vIn.x*6.,vIn.y*3.+uTime*.5,vIn.z*6.));
      diffuseColor.rgb=mix(uOld,diffuseColor.rgb,smoothstep(0.,.5,uMix*1.75-down*.65-plume*.6));`,
    )
    .replace(
      '#include <transmission_fragment>',
      `#include <transmission_fragment>
      float lit=.62+.5*clamp(normal.y*.3-normal.x*.45+.5,0.,1.);
      totalDiffuse=mix(totalDiffuse,min(vec3(1.),diffuseColor.rgb*1.5)*lit,uBody*.62);
      float fogged=clamp(uFog*(.72+.62*fb(vIn*vec3(7.,5.,7.)+vec3(0.,uTime*.22,0.))),0.,1.);
      totalDiffuse=mix(totalDiffuse,uCloud*(.5+.5*clamp(normal.y*.3-normal.x*.4+.55,0.,1.)),fogged);`,
    );
};

export interface LiquidLook {
  colour: string;
  /** Colour it is changing from, and how far the change has spread. */
  flow?: { from: string; to: string; t: number } | undefined;
  /** 0 clear, 1 opaque. */
  depth: number;
  cloud?: { colour: string; amount: number } | null;
  stir?: number;
}
/** A body of liquid inside a wall: bends the light behind it, with a raised edge at the glass. */
export function LiquidBody({ wall, top, look }: { wall: readonly Point[]; top: number; look: LiquidLook }) {
  const detail = useDetail();
  const bottom = wall[0]![1];
  const geometry = useDisposed(
    useMemo(() => {
      const edge = wall.at(-1)![0];
      const rise = Math.min(0.022, edge * 0.12);
      return lathe([...wall.slice(0, -1), [edge, top + rise], [edge * 0.985, top + rise], [Math.max(0, edge - rise * 1.6), top + rise * 0.3], [Math.max(0, edge - rise * 3.4), top], [0, top]]);
    }, [wall, top]),
  );
  const [uniforms] = useState(liquidUniforms);
  const held = useRef(uniforms);
  const [patch] = useState(() => patchLiquid(uniforms));
  const { colour, flow, depth, cloud, stir = 0 } = look;
  useFrame(({ clock }) => {
    const u = held.current;
    u.uTime.value = clock.elapsedTime;
    u.uMix.value = flow ? flow.t : 1;
    u.uOld.value.set(flow ? flow.from : colour);
    u.uStir.value = stir;
    u.uFog.value = cloud ? Math.min(0.97, cloud.amount) : 0;
    u.uCloud.value.set(cloud ? cloud.colour : '#ffffff');
    u.uTop.value = top;
    // Light scattered back by a strong colour; without it a deep red would look black.
    u.uBody.value = depth;
    u.uDeep.value = top - bottom;
  });
  const high = detail === 'high';
  const body = Math.max(depth, cloud?.amount ?? 0);
  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshPhysicalMaterial
        key={detail}
        onBeforeCompile={patch}
        customProgramCacheKey={() => `liquid-${detail}`}
        color={flow ? flow.to : colour}
        transmission={high ? 1 : 0}
        ior={1.33}
        thickness={high ? Math.min(0.7, wall.at(-1)![0] * 1.5) : 0}
        roughness={0.03}
        transparent={!high}
        opacity={high ? 1 : 0.42 + Math.min(0.5, body * 0.55)}
        specularIntensity={0.9}
        envMapIntensity={0.9}
        side={high ? FrontSide : DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Settled solid: a low uneven heap that fills the bottom of the vessel. */
export function Bed({ wall, colour }: { wall: readonly Point[]; colour: string }) {
  const geometry = useDisposed(
    useMemo(() => {
      const [edge, top] = wall.at(-1)!;
      const made = lathe([...wall, [edge * 0.72, top + edge * 0.05], [edge * 0.36, top + edge * 0.12], [0, top + edge * 0.15]], 40);
      const at = made.getAttribute('position');
      for (let i = 0; i < at.count; i++)
        if (at.getY(i) >= top - 1e-4) at.setY(i, at.getY(i) + (scatter(i % (wall.length + 3), 4) + Math.sin(at.getX(i) * 31) * Math.cos(at.getZ(i) * 27)) * edge * 0.05);
      made.computeVertexNormals();
      return made;
    }, [wall]),
  );
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={colour} roughness={1} side={DoubleSide} />
    </mesh>
  );
}

const place = new Object3D();
/** Draws `count` copies of a shape; `move` sets each one's place every frame. */
function useSwarm(count: number, move: (i: number, time: number, at: Object3D) => void) {
  const ref = useRef<InstancedMesh>(null);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      place.rotation.set(0, 0, 0);
      move(i, clock.elapsedTime, place);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return ref;
}

/** Flakes drifting down through the liquid. */
export function Flakes({ radius, from, to, colour, amount }: { radius: number; from: number; to: number; colour: string; amount: number }) {
  const count = 90;
  const ref = useSwarm(count, (i, time, at) => {
    const t = (scatter(i, 1) + time * (0.05 + scatter(i, 2) * 0.07)) % 1;
    const a = i * 2.4 + Math.sin(time * 0.6 + i) * 0.5;
    const r = radius * 0.92 * Math.sqrt(scatter(i, 3));
    at.position.set(Math.cos(a) * r, to - (to - from) * t, Math.sin(a) * r);
    at.rotation.set(time * 0.8 + i, i, time * 0.5);
    at.scale.setScalar(i < count * Math.min(1, amount * 1.4) ? 0.6 + scatter(i, 5) * 0.9 : 0);
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false} renderOrder={3}>
      <icosahedronGeometry args={[0.014, 0]} />
      <meshStandardMaterial color={colour} roughness={1} />
    </instancedMesh>
  );
}

/** Gas leaving a liquid: rising bubbles that grow, and froth at the surface when it is brisk. */
export function Fizz({ radius, from, to, strength, source }: { radius: number; from: number; to: number; strength: number; source?: number | undefined }) {
  const count = 70;
  const live = Math.ceil(count * Math.min(1, 0.18 + strength));
  const bubbles = useSwarm(count, (i, time, at) => {
    const speed = 0.5 + scatter(i, 1) * 0.5 + strength * 0.6;
    const t = (scatter(i, 2) + time * speed) % 1;
    const a = i * 2.4;
    const start = (source ?? radius * 0.85) * Math.sqrt(scatter(i, 3));
    const r = start + (radius * 0.8 * Math.sqrt(scatter(i, 4)) - start) * t;
    at.position.set(Math.cos(a + Math.sin(time * 3 + i) * 0.2) * r, from + (to - from) * t, Math.sin(a) * r);
    at.scale.setScalar(i < live ? 0.35 + t * 0.75 + scatter(i, 6) * 0.4 : 0);
  });
  const froth = strength > 0.3 ? Math.round(60 * Math.min(1, strength)) : 0;
  const foam = useSwarm(60, (i, time, at) => {
    const a = i * 2.4;
    const r = radius * (0.35 + 0.62 * Math.sqrt(scatter(i, 7)));
    at.position.set(Math.cos(a) * r, to + 0.012 + scatter(i, 8) * 0.05 * strength, Math.sin(a) * r);
    at.scale.setScalar(i < froth ? 0.5 + 0.9 * Math.abs(Math.sin(time * (1 + scatter(i, 9) * 2) + i)) : 0);
  });
  const skin = <meshPhysicalMaterial color="#f4fbff" transparent opacity={0.45} roughness={0.04} clearcoat={1} envMapIntensity={1.6} depthWrite={false} />;
  return (
    <>
      <instancedMesh ref={bubbles} args={[undefined, undefined, count]} frustumCulled={false} renderOrder={3}>
        <sphereGeometry args={[0.019, 10, 8]} />
        {skin}
      </instancedMesh>
      <instancedMesh ref={foam} args={[undefined, undefined, 60]} frustumCulled={false} renderOrder={4}>
        <sphereGeometry args={[0.026, 10, 8]} />
        {skin}
      </instancedMesh>
    </>
  );
}

const softDisc = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  if (c) {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffffffff');
    g.addColorStop(0.45, '#ffffff77');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
};
/** Not shared for the life of the page: a texture remembers every renderer that has drawn it. */
const useDisc = () => {
  const [map] = useState(softDisc);
  useEffect(() => () => map.dispose(), [map]);
  return map;
};

/** Vapour, smoke and coloured gas: soft puffs that widen and fade as they travel. */
export function Vapour({ from, to, colour, count = 12, size = 0.3, seconds = 2.2, spread = 0.1, opacity = 0.3 }: { from: Vec3; to: Vec3; colour: string; count?: number; size?: number; seconds?: number; spread?: number; opacity?: number }) {
  const ref = useRef<Group>(null);
  const map = useDisc();
  useFrame(({ clock }) => {
    ref.current?.children.forEach((child, i) => {
      const t = (clock.elapsedTime / (seconds * (0.8 + scatter(i, 1) * 0.5)) + scatter(i, 2)) % 1;
      const wide = spread * (0.4 + t * 1.5);
      child.position.set(
        from[0] + (to[0] - from[0]) * t + Math.sin(i * 2.4 + clock.elapsedTime * 0.7) * wide,
        from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t + Math.cos(i * 2.4) * wide,
      );
      child.scale.setScalar(size * (0.45 + t * 1.3));
      const { material } = child as unknown as { material: { opacity: number } };
      material.opacity = opacity * Math.sin(Math.PI * t);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: count }, (_, i) => (
        <sprite key={i} renderOrder={7}>
          <spriteMaterial map={map} color={colour} transparent opacity={0} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

const FIRE = {
  vertexShader:
    'varying vec3 vN;varying vec3 vV;varying vec3 vP;uniform float time;void main(){vec3 q=position;float k=smoothstep(.1,.9,q.y);q.x+=sin(time*9.+q.y*7.)*.035*k;q.z+=cos(time*7.+q.y*6.)*.03*k;vec4 p=modelViewMatrix*vec4(q,1.);vP=position;vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform vec3 tint;uniform vec3 base;uniform float time;uniform float strength;varying vec3 vN;varying vec3 vV;varying vec3 vP;${NOISE}
  void main(){float face=abs(dot(normalize(vN),normalize(vV)));float body=pow(face,1.35);float up=vP.y/.9;
  float lick=fb(vec3(vP.x*7.,vP.y*4.-time*3.2,vP.z*7.));
  float fade=smoothstep(1.02,.35,up+lick*.28)*smoothstep(-.02,.05,up);
  gl_FragColor=vec4(mix(base,tint,smoothstep(.02,.42,up)),body*fade*strength);}`,
};
const fireUniforms = () => ({ tint: { value: new Color() }, base: { value: new Color('#3f7dff') }, time: { value: 0 }, strength: { value: 1 } });
const OUTER: readonly Point[] = [[0.02, 0], [0.11, 0.05], [0.15, 0.18], [0.14, 0.34], [0.1, 0.55], [0.05, 0.76], [0, 0.92]];
function FireSkin({ shape, colour, strength }: { shape: readonly Point[]; colour: string; strength: number }) {
  const geometry = useDisposed(useMemo(() => lathe(shape, 32), [shape]));
  const [uniforms] = useState(fireUniforms);
  const held = useRef(uniforms);
  useFrame(({ clock }) => {
    held.current.time.value = clock.elapsedTime;
    held.current.tint.value.set(colour);
    held.current.strength.value = strength;
  });
  return (
    <mesh geometry={geometry} renderOrder={6}>
      <shaderMaterial args={[{ ...FIRE, uniforms, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }]} />
    </mesh>
  );
}
/** A burner flame: blue at the mouth, a pale inner cone, and the colour a salt gives it above. */
export function Fire({ colour, y, size }: { colour: string; y: number; size: number }) {
  return (
    <group position={[0, y, 0]} scale={size}>
      <FireSkin shape={OUTER} colour={colour} strength={1.15} />
      <group scale={[0.52, 0.42, 0.52]}>
        <FireSkin shape={OUTER} colour="#d9f0ff" strength={1.5} />
      </group>
      <pointLight position={[0, 0.5, 0.3]} color={colour} intensity={1.6} distance={4} />
    </group>
  );
}

/** Rings running outwards where a stream meets a surface. */
export function Ripples({ at, radius, colour }: { at: Vec3; radius: number; colour: string }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((child, i) => {
      const t = (clock.elapsedTime * 1.6 + i / 3) % 1;
      child.scale.setScalar(0.15 + t);
      (child as unknown as { material: { opacity: number } }).material.opacity = 0.6 * (1 - t);
    });
  });
  return (
    <group ref={ref} position={[at[0], at[1] + 0.012, at[2]]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]} renderOrder={6}>
          <torusGeometry args={[radius, radius * 0.05, 6, 32]} />
          <meshBasicMaterial color={colour} transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Soft dark patch where an object meets the bench. */
export function Contact({ at, half, strength = 0.5 }: { at: Vec3; half: number; strength?: number }) {
  const map = useDisc();
  return (
    <mesh position={[at[0], 0.004, at[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[half * 3.1, half * 2.7]} />
      <meshBasicMaterial map={map} color="#05090c" transparent opacity={strength} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
