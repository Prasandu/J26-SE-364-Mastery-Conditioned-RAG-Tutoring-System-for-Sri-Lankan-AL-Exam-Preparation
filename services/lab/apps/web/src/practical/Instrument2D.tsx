import { useId, type ReactNode } from 'react';
import { COLOURS, WATER, heightOf, type BenchItem } from './benchModel';
import { blend } from './choreography';
import { innerBetween, isGlass, profileOf, radiusAt, surfaceOf, type GlassKind, type Point } from './profiles';

/** Drawing scale: SVG units per bench unit. */
export const U = 112;
const n = (v: number) => Math.round(v * 10) / 10;
/** Closed outline from a half profile. */
const outline = (points: readonly Point[]) => {
  const right = points.map(([r, y]) => `${n(r * U)} ${n(-y * U)}`);
  const left = [...points].reverse().map(([r, y]) => `${n(-r * U)} ${n(-y * U)}`);
  return `M${[...right, ...left].join('L')}Z`;
};
const dark = (colour: string, by = 0.35) => blend(colour, '#10202c', by);
const light = (colour: string, by = 0.5) => blend(colour, '#ffffff', by);
const clearish = (colour: string) => colour.toLowerCase() === WATER;

/** Shared paints. Rendered once inside the bench drawing. */
export function BenchPaints() {
  return (
    <defs>
      <linearGradient id="pb-glass">
        <stop offset="0" stopColor="#fff" stopOpacity=".62" />
        <stop offset=".12" stopColor="#dff1fa" stopOpacity=".2" />
        <stop offset=".6" stopColor="#cfe7f3" stopOpacity=".07" />
        <stop offset=".88" stopColor="#bddcec" stopOpacity=".24" />
        <stop offset="1" stopColor="#fff" stopOpacity=".5" />
      </linearGradient>
      <linearGradient id="pb-depth">
        <stop offset="0" stopColor="#0a1a26" stopOpacity=".34" />
        <stop offset=".2" stopColor="#fff" stopOpacity=".22" />
        <stop offset=".55" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#0a1a26" stopOpacity=".38" />
      </linearGradient>
      <linearGradient id="pb-steel">
        <stop offset="0" stopColor="#7d8b95" />
        <stop offset=".25" stopColor="#f4f7f9" />
        <stop offset=".55" stopColor="#b3bfc7" />
        <stop offset="1" stopColor="#5e6b75" />
      </linearGradient>
      <linearGradient id="pb-brass">
        <stop offset="0" stopColor="#8a6a26" />
        <stop offset=".3" stopColor="#f0d891" />
        <stop offset="1" stopColor="#7c5c1e" />
      </linearGradient>
      <linearGradient id="pb-case" x2="0" y2="1">
        <stop offset="0" stopColor="#f7fafb" />
        <stop offset="1" stopColor="#b9c8d2" />
      </linearGradient>
      <linearGradient id="pb-dark" x2="0" y2="1">
        <stop offset="0" stopColor="#3d5668" />
        <stop offset="1" stopColor="#1b2d3a" />
      </linearGradient>
      <linearGradient id="pb-wood" x2="0" y2="1">
        <stop offset="0" stopColor="#d9a566" />
        <stop offset="1" stopColor="#9c6a33" />
      </linearGradient>
      <linearGradient id="pb-mirror">
        <stop offset="0" stopColor="#8b979f" />
        <stop offset=".2" stopColor="#fdfefe" />
        <stop offset=".45" stopColor="#aab4ba" />
        <stop offset=".7" stopColor="#f1f4f5" />
        <stop offset="1" stopColor="#77838b" />
      </linearGradient>
      <radialGradient id="pb-shadow">
        <stop offset="0" stopColor="#0b1a24" stopOpacity=".5" />
        <stop offset="1" stopColor="#0b1a24" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pb-heat">
        <stop offset="0" stopColor="#fff3b0" stopOpacity=".75" />
        <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
      </radialGradient>
      <filter id="pb-blur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>
  );
}

/** Small grains, placed by a fixed rule so the drawing never flickers. */
function Grains({ colour, width, height, count = 26 }: { colour: string; width: number; height: number; count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const u = ((i * 61) % 97) / 97;
        const v = ((i * 37) % 53) / 53;
        return (
          <circle
            key={i}
            cx={n((u * 2 - 1) * width * (1 - v * 0.55))}
            cy={n(-v * height)}
            r={n(1.6 + (i % 3) * 0.9)}
            fill={i % 2 ? light(colour, 0.4) : dark(colour, 0.14)}
          />
        );
      })}
    </>
  );
}

function Bubbles({ width, from, to }: { width: number; from: number; to: number }) {
  return (
    <g className="pb-bubbles" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={n((((i * 47) % 19) / 9.5 - 1) * width * 0.7)}
          cy={n(-from)}
          r={n(2.2 + (i % 4) * 1.1)}
          fill="#fff"
          fillOpacity=".35"
          stroke="#fff"
          strokeWidth="1"
        >
          <animate attributeName="cy" from={n(-from)} to={n(-to)} dur={`${1.1 + (i % 5) * 0.28}s`} begin={`${i * -0.31}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" dur={`${1.1 + (i % 5) * 0.28}s`} begin={`${i * -0.31}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

function Flame({ colour, y, size = 1 }: { colour: string; y: number; size?: number }) {
  return (
    <g transform={`translate(0 ${-y}) scale(${size})`}>
      <ellipse cy="-34" rx="44" ry="60" fill="url(#pb-heat)" />
      <path d="M-13 0C-22-30-9-52 0-88C9-52 22-30 13 0Z" fill={colour} opacity=".78">
        <animate attributeName="d" dur=".5s" repeatCount="indefinite" values="M-13 0C-22-30-9-52 0-88C9-52 22-30 13 0Z;M-13 0C-20-34-12-54 3-94C10-50 20-28 13 0Z;M-13 0C-22-30-9-52 0-88C9-52 22-30 13 0Z" />
      </path>
      <path d="M-7 0C-11-18-4-28 0-44C4-28 11-18 7 0Z" fill={light(colour, 0.72)} opacity=".95" />
    </g>
  );
}

/** Any lathe-shaped vessel with whatever is inside it. */
function Glassware({ item, kind, children }: { item: BenchItem; kind: GlassKind; children?: ReactNode }) {
  const clip = useId();
  const profile = profileOf(kind);
  const c = item.contents;
  const [bottom, top] = profile.liquid;
  const surface = surfaceOf(profile, c.level);
  const width = (y: number) => Math.max(0.006, radiusAt(profile, y) - profile.wall) * U;
  const inside = outline(innerBetween(profile, bottom, top));
  const wet = c.level > 0.015;
  const wide = width(surface);
  const solidRadius = width(bottom + 0.1);
  const mix = c.mix;
  const layerFrom = bottom + (surface - bottom) * (mix?.below || 0.5);
  const bedTop = bottom + Math.min(0.5, (surface - bottom) * 0.5) * (mix?.bed?.amount ?? 0);
  const upright = Math.cos(item.tilt) > 0.5;
  const amber = kind === 'reagent_bottle';
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={inside} />
        </clipPath>
      </defs>
      <path d={outline(profile.outer)} fill={amber ? '#8a4b1c' : '#dcedf5'} fillOpacity={amber ? 0.5 : 0.1} />
      <g clipPath={`url(#${clip})`}>
        {c.gas && (
          <rect x={-profile.radius * U} y={-top * U} width={profile.radius * 2 * U} height={(top - (wet ? surface : bottom)) * U} fill={c.gas} opacity=".62">
            <animate attributeName="opacity" values=".5;.7;.5" dur="4s" repeatCount="indefinite" />
          </rect>
        )}
        {wet && (
          <>
            <rect
              data-liquid={c.colour}
              x={-profile.radius * U}
              y={-surface * U}
              width={profile.radius * 2 * U}
              height={surface * U}
              fill={c.colour}
              fillOpacity={mix ? n(0.4 + 0.55 * mix.depth) : c.cloudy ? 0.97 : clearish(c.colour) ? 0.46 : 0.86}
            />
            {c.cloudy && (
              <rect x={-profile.radius * U} y={-surface * U} width={profile.radius * 2 * U} height={surface * U} fill="#fbfaf0" fillOpacity=".72">
                <animate attributeName="fill-opacity" values=".62;.8;.62" dur="3.4s" repeatCount="indefinite" />
              </rect>
            )}
            {mix?.cloud && mix.cloud.amount > 0.01 && (
              <rect data-cloud={mix.cloud.colour} x={-profile.radius * U} y={-surface * U} width={profile.radius * 2 * U} height={surface * U} fill={mix.cloud.colour} fillOpacity={n(Math.min(0.94, mix.cloud.amount))} />
            )}
            {c.layer && (
              <>
                <rect x={-profile.radius * U} y={-surface * U} width={profile.radius * 2 * U} height={(surface - layerFrom) * U} fill={c.layer} fillOpacity=".95" />
                <path d={`M${-width(layerFrom)} ${-layerFrom * U}q${width(layerFrom)} 9 ${width(layerFrom) * 2} 0`} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2" />
              </>
            )}
            {c.ring && <rect x={-profile.radius * U} y={-layerFrom * U - 6} width={profile.radius * 2 * U} height="12" rx="6" fill={c.ring} />}
            <rect x={-profile.radius * U} y={-surface * U} width={profile.radius * 2 * U} height={surface * U} fill="url(#pb-depth)" />
          </>
        )}
        {mix?.bed && mix.bed.amount > 0.01 && (
          <g data-bed={mix.bed.colour}>
            <rect x={-profile.radius * U} y={n(-bedTop * U)} width={profile.radius * 2 * U} height={n(bedTop * U)} fill={mix.bed.colour} />
            <g transform={`translate(0 ${n(-bedTop * U)})`}>
              <Grains colour={mix.bed.colour} width={width(bedTop)} height={7} />
            </g>
          </g>
        )}
        {c.solid && c.solidForm === 'powder' && (
          <g transform={`translate(0 ${-bottom * U})`}>
            <ellipse rx={solidRadius * 1.15} ry={Math.min(26, solidRadius * 0.55 + 6)} fill={c.solid} />
            <Grains colour={c.solid} width={solidRadius} height={Math.min(24, solidRadius * 0.5 + 5)} />
          </g>
        )}
        {c.solid && c.solidForm === 'metal' && (
          <g transform={`translate(0 ${-bottom * U}) rotate(${Math.min(9, 200 / profile.radius / U)})${mix ? ` scale(${n(0.35 + 0.65 * mix.metalLeft)})` : ''}`}>
            <rect x="-7" y={-heightOf(kind) * U * 0.44} width="14" height={heightOf(kind) * U * 0.43} rx="2" fill={c.solid} stroke={dark(c.solid)} />
            <rect x="-4" y={-heightOf(kind) * U * 0.43} width="3" height={heightOf(kind) * U * 0.4} fill="#fff" opacity=".55" />
            {c.coating && (
              <g>
                <rect x="-9" y={-heightOf(kind) * U * 0.36} width="18" height={heightOf(kind) * U * 0.355} rx="4" fill={c.coating} />
                <g transform="translate(0 -4)">
                  <Grains colour={c.coating} width={11} height={heightOf(kind) * U * 0.33} count={34} />
                </g>
              </g>
            )}
          </g>
        )}
        {c.mirror && (
          <rect x={-profile.radius * U} y={-surface * U - 14} width={profile.radius * 2 * U} height={surface * U + 14} fill="url(#pb-mirror)" opacity=".94" />
        )}
        {(c.bubbles || (mix && (mix.fizz > 0.02 || mix.boiling))) && wet && <Bubbles width={Math.min(wide, width(bottom + 0.2))} from={bottom * U + 4} to={surface * U - 2} />}
        {kind === 'ice_bath' && (
          <g>
            {[-78, -44, -8, 30, 66].map((x, i) => (
              <rect key={x} x={x - 14} y={-surface * U - 9 + (i % 2) * 7} width="28" height="25" rx="5" transform={`rotate(${(i % 3) * 14 - 12} ${x} ${-surface * U})`} fill="#eaf8ff" fillOpacity=".82" stroke="#fff" strokeWidth="1.5" />
            ))}
          </g>
        )}
      </g>
      {wet && upright && (
        <ellipse cx="0" cy={n(-surface * U)} rx={n(wide)} ry={n(Math.max(1.5, wide * 0.13))} fill={light(c.layer ?? (c.cloudy ? '#f5f3e6' : c.colour), 0.35)} fillOpacity={clearish(c.colour) && !c.cloudy ? 0.55 : 0.92} stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
      )}
      <path d={outline(profile.outer)} fill="url(#pb-glass)" stroke="#e8f6fd" strokeOpacity=".85" strokeWidth="2" strokeLinejoin="round" />
      <Marks kind={kind} />
      <ellipse cy={n(-profile.height * U)} rx={n(profile.mouth * U)} ry={n(Math.max(1.5, profile.mouth * U * 0.16))} fill="#eef9ff" fillOpacity=".22" stroke="#f6fcff" strokeWidth="1.6" />
      {children}
    </g>
  );
}

function Marks({ kind }: { kind: GlassKind }) {
  const profile = profileOf(kind);
  if (!profile.scale) return null;
  const [from, to, count] = profile.scale;
  return (
    <g stroke="#f2fbff" strokeOpacity=".8" strokeWidth="1.2">
      {Array.from({ length: count + 1 }, (_, i) => {
        const y = count ? from + ((to - from) * i) / count : from;
        const r = radiusAt(profile, y) * U;
        const long = i % 5 === 0 || count < 8;
        return count ? (
          <path key={i} d={`M${n(r * 0.2)} ${n(-y * U)}H${n(r * (long ? 0.86 : 0.62))}`} />
        ) : (
          <ellipse key={i} cy={n(-y * U)} rx={n(r)} ry={n(Math.max(1, r * 0.16))} fill="none" />
        );
      })}
    </g>
  );
}

const MOLECULE: Readonly<Record<string, readonly (readonly [number, number, boolean?])[]>> = {
  linear: [[-1, 0], [1, 0]],
  bent: [[-0.82, 0.55], [0.82, 0.55]],
  trigonal_planar: [[0, -1], [-0.87, 0.5], [0.87, 0.5]],
  tetrahedral: [[0, -1], [-0.95, 0.42], [0.62, 0.72], [0.82, 0.12, true]],
  trigonal_pyramidal: [[-0.95, 0.42], [0.42, 0.82], [0.9, 0.12, true]],
  seesaw: [[0, -1], [0, 1], [-0.86, 0.34], [0.86, 0.3, true]],
  t_shaped: [[0, -1], [0, 1], [1, 0]],
  square_planar: [[-0.92, -0.34], [0.92, -0.34, true], [0.92, 0.4], [-0.92, 0.4]],
  square_pyramidal: [[-0.92, -0.2], [0.92, -0.2, true], [0.92, 0.5], [-0.92, 0.5], [0, -1]],
  octahedral: [[-0.92, -0.32], [0.92, -0.32, true], [0.92, 0.38], [-0.92, 0.38], [0, -1], [0, 1]],
};

/** One instrument, standing on the origin and drawn upwards. */
export function Instrument2D({ item }: { item: BenchItem }) {
  const { kind, contents: c, data } = item;
  const H = heightOf(kind) * U;
  if (isGlass(kind)) {
    switch (kind) {
      case 'burette':
        return (
          <Glassware item={item} kind={kind}>
            <rect x="-17" y={-0.45 * U} width="34" height="7" rx="3" fill="#f6fafb" stroke="#4a6579" />
            <circle cy={-0.42 * U} r="6" fill="#2d6f96" stroke="#dff1fa" />
          </Glassware>
        );
      case 'separating_funnel':
        return (
          <Glassware item={item} kind={kind}>
            <rect x="-20" y={-0.55 * U} width="40" height="7" rx="3" fill="#f6fafb" stroke="#4a6579" />
            <rect x="-16" y={-2.28 * U} width="32" height="15" rx="4" fill="#3d7fa6" stroke="#dff1fa" />
          </Glassware>
        );
      case 'volumetric_flask':
        return (
          <Glassware item={item} kind={kind}>
            {data.tag && (
              <g data-tag>
                <rect x="-38" y={-0.66 * U} width="76" height="40" rx="3" fill="#fffdf4" stroke="#c9b98f" />
                {data.tag.map((line, i) => (
                  <text key={i} y={-0.66 * U + 17 + i * 15} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1b2f3b">{line}</text>
                ))}
              </g>
            )}
          </Glassware>
        );
      case 'reagent_bottle':
        return (
          <Glassware item={item} kind={kind}>
            <rect x="-30" y={-0.68 * U} width="60" height="40" rx="4" fill="#fbfaf5" stroke="#c9b98f" />
            <rect x="-22" y={-0.58 * U} width="44" height="4" rx="2" fill="#5b7486" />
            <rect x="-22" y={-0.5 * U} width="28" height="4" rx="2" fill="#9fb1bd" />
            {Math.abs(item.tilt) < 0.4 && <rect x="-24" y={-1.3 * U} width="48" height="22" rx="5" fill="#22323e" stroke="#4d6474" />}
          </Glassware>
        );
      case 'stoppered_bottle':
        return (
          <Glassware item={item} kind={kind}>
            {Math.abs(item.tilt) < 0.4 && <path d={`M-18 ${-1.22 * U}h36l6-22h-48Z`} fill="#d7ebf5" fillOpacity=".8" stroke="#fff" />}
          </Glassware>
        );
      case 'dropper':
        return (
          <Glassware item={item} kind={kind}>
            <path d={`M-9 ${-0.84 * U}C-16 ${-1.02 * U}-10 ${-1.16 * U} 0 ${-1.16 * U}C10 ${-1.16 * U} 16 ${-1.02 * U} 9 ${-0.84 * U}Z`} fill="#b8452f" stroke="#7e2918" />
            <path d={`M-6 ${-0.92 * U}q-3-12 2-20`} stroke="#f0a794" strokeWidth="3" fill="none" strokeLinecap="round" />
          </Glassware>
        );
      case 'pipette':
        return (
          <Glassware item={item} kind={kind}>
            <path d={`M-5 ${-2.34 * U}c-20-8-20-40 5-42s25 34 5 42Z`} fill="#c7543a" stroke="#832f1c" />
          </Glassware>
        );
      case 'water_bath':
        return (
          <Glassware item={item} kind={kind}>
            <rect x={-1.02 * U} y={-0.17 * U} width={2.04 * U} height="19" rx="5" fill="url(#pb-dark)" />
            <circle cx={0.78 * U} cy={-0.085 * U} r="5" fill="#ff7b54" />
          </Glassware>
        );
      case 'calorimeter':
        return (
          <g>
            <path d={`M${-0.66 * U} 0L${-0.72 * U} ${-1.16 * U}H${0.72 * U}L${0.66 * U} 0Z`} fill="#eef1f0" stroke="#c0c9cc" strokeWidth="2" />
            <Glassware item={item} kind={kind} />
            <rect x={-0.76 * U} y={-1.26 * U} width={1.52 * U} height="13" rx="5" fill="#dfe5e5" stroke="#b4bfc3" />
          </g>
        );
      case 'mortar':
        return (
          <g>
            <path d={outline(profileOf(kind).outer)} fill="#f3f1ec" stroke="#bdb6a8" strokeWidth="2" />
            {c.solid && (
              <g transform={`translate(0 ${-0.44 * U})`}>
                <ellipse rx="46" ry="9" fill={c.solid} />
                <Grains colour={c.solid} width={40} height={9} />
              </g>
            )}
            <path d={`M10 ${-0.4 * U}L52 ${-1.05 * U}`} stroke="#e6e1d6" strokeWidth="17" strokeLinecap="round" />
            <path d={`M10 ${-0.4 * U}L52 ${-1.05 * U}`} stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
          </g>
        );
      case 'crucible':
        return (
          <g>
            <path d={outline(profileOf(kind).outer)} fill="#f5f2ec" stroke="#b9b1a2" strokeWidth="2" />
            {c.level > 0.05 && <ellipse cy={-0.4 * U} rx="34" ry="6" fill={c.cloudy ? '#f4f3ea' : c.colour} />}
            <path d={`M-45 ${-0.45 * U}Q0 ${-0.62 * U} 45 ${-0.45 * U}Z`} fill="#fbf9f4" stroke="#b9b1a2" strokeWidth="2" />
            <circle cy={-0.585 * U} r="5" fill="#fbf9f4" stroke="#b9b1a2" strokeWidth="2" />
          </g>
        );
      case 'filter_flask':
        return (
          <Glassware item={item} kind={kind}>
            <path d={`M21 ${-0.95 * U}h34v11h-28`} fill="#dff0f8" fillOpacity=".5" stroke="#eaf7fd" strokeWidth="2" />
            <path d={`M-16 ${-1.2 * U}L-22 ${-1.42 * U}H22L16 ${-1.2 * U}Z`} fill="#33454f" />
            <path d={`M-46 ${-1.44 * U}V${-1.72 * U}H46V${-1.44 * U}L16 ${-1.38 * U}H-16Z`} fill="#f4f2ed" stroke="#bcb5a7" strokeWidth="2" />
          </Glassware>
        );
      case 'evaporating_dish':
        return (
          <g>
            <path d={outline(profileOf(kind).outer)} fill="#f5f2ec" stroke="#b9b1a2" strokeWidth="2" />
            {c.level > 0.05 && <ellipse cy={-0.27 * U} rx="44" ry="6" fill={c.cloudy ? '#f4f3ea' : c.colour} />}
            {c.solid && <ellipse cy={-0.27 * U} rx="30" ry="5" fill={c.solid} />}
            <ellipse cy={-0.33 * U} rx={0.53 * U} ry="8" fill="none" stroke="#fffdf8" strokeWidth="3" />
          </g>
        );
      default:
        return <Glassware item={item} kind={kind} />;
    }
  }
  switch (kind) {
    case 'glass_rod':
      return (
        <g>
          <rect x="-4" y={-H} width="8" height={H} rx="4" fill="#e4f3fa" fillOpacity=".75" stroke="#fff" />
          <rect x="-2" y={-H + 6} width="2.4" height={H - 14} rx="1" fill="#fff" />
        </g>
      );
    case 'thermometer':
      return (
        <g>
          <rect x="-7" y={-H} width="14" height={H - 6} rx="7" fill="#eef8fc" fillOpacity=".8" stroke="#fff" strokeWidth="1.5" />
          <circle cy="-9" r="9" fill="#d3303a" />
          <rect x="-2" y={-H * 0.52} width="4" height={H * 0.52 - 8} fill="#d3303a" />
          <path d={Array.from({ length: 12 }, (_, i) => `M1 ${n(-H * 0.2 - i * 15)}h${i % 5 ? 4 : 6}`).join('')} stroke="#39566a" strokeWidth="1.2" />
        </g>
      );
    case 'burner':
      return (
        <g>
          <path d="M14-14C60-14 70-2 130 0" fill="none" stroke="#b5522e" strokeWidth="9" strokeLinecap="round" />
          <path d="M-38 0H38L30-13H-30Z" fill="url(#pb-steel)" />
          <rect x="-15" y="-34" width="30" height="22" rx="4" fill="url(#pb-brass)" />
          <circle cx="0" cy="-23" r="6" fill="#33454f" />
          <rect x="-10" y={-H + 8} width="20" height={H - 40} fill="url(#pb-steel)" />
          <rect x="-13" y={-H} width="26" height="10" rx="3" fill="url(#pb-steel)" />
          {c.flame && <Flame colour={c.flame} y={H} size={item.y < 0 ? 0.55 : 0.5} />}
        </g>
      );
    case 'tripod':
      return (
        <g>
          <path d={`M-52 ${-H + 4}L-66 0M52 ${-H + 4}L66 0M0 ${-H + 4}V-6`} stroke="#4d5f6b" strokeWidth="7" strokeLinecap="round" />
          <rect x="-66" y={-H} width="132" height="7" rx="3" fill="url(#pb-steel)" />
          <path d={`M-50 ${-H - 1}H50`} stroke="#d8d2c4" strokeWidth="4" strokeDasharray="5 3" />
        </g>
      );
    case 'retort_stand':
      return (
        <g>
          <rect x="-46" y="-13" width="150" height="13" rx="4" fill="url(#pb-dark)" />
          <rect x="-5" y={-H} width="10" height={H - 8} rx="4" fill="url(#pb-steel)" />
          <g transform={`translate(0 ${-(item.grip?.[1] ?? 3.1) * U})`}>
            <rect x="-12" y="-11" width="24" height="22" rx="4" fill="#3f5a6c" />
            <path d={`M8 0H${item.grip ? item.grip[0] * U : 92}`} stroke="#8fa0ab" strokeWidth="6" strokeLinecap="round" />
            {item.grip ? (
              <rect x={-0.34 * U} y="-9" width={0.68 * U} height="18" rx="6" transform={`translate(${item.grip[0] * U} 0) rotate(${(-item.grip[2] * 180) / Math.PI})`} fill="#3f5a6c" stroke="#22323e" strokeWidth="2" />
            ) : (
              <path d="M90-13q20 13 0 26" fill="none" stroke="#3f5a6c" strokeWidth="7" strokeLinecap="round" />
            )}
          </g>
        </g>
      );
    case 'stopwatch':
      return (
        <g transform={`translate(0 ${-H / 2})`}>
          <rect x="-8" y={-H / 2 - 2} width="16" height="13" rx="3" fill="url(#pb-steel)" />
          <circle r="43" fill="url(#pb-steel)" />
          <circle r="36" fill="#fbfdfe" stroke="#4d6474" strokeWidth="2" />
          <path d={Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return `M${n(Math.sin(a) * 31)} ${n(-Math.cos(a) * 31)}L${n(Math.sin(a) * 26)} ${n(-Math.cos(a) * 26)}`;
          }).join('')} stroke="#27404f" strokeWidth="2" />
          <path d="M0 5V-25" stroke="#d3303a" strokeWidth="3" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="8s" repeatCount="indefinite" />
          </path>
          <circle r="4" fill="#27404f" />
        </g>
      );
    case 'balance':
      return (
        <g>
          <path d={`M-84 0L-76-34H76L84 0Z`} fill="url(#pb-case)" stroke="#8fa3b0" strokeWidth="2" />
          <rect x="-48" y="-27" width="96" height="20" rx="4" fill="#16323f" />
          <text x="0" y="-12" textAnchor="middle" fontSize="14" fontFamily="ui-monospace, monospace" fill={c.on ? '#8dffb8' : '#3f6a62'}>{c.on ? '▮▮.▮▮ g' : '– – –'}</text>
          <rect x="-8" y="-40" width="16" height="8" fill="url(#pb-steel)" />
          <ellipse cy="-40" rx="66" ry="7" fill="url(#pb-steel)" />
        </g>
      );
    case 'power_supply':
      return (
        <g>
          <rect x="-78" y={-H} width="156" height={H - 6} rx="10" fill="url(#pb-case)" stroke="#8fa3b0" strokeWidth="2" />
          <rect x="-60" y={-H + 14} width="76" height="32" rx="5" fill="#14303d" />
          <text x="-22" y={-H + 37} textAnchor="middle" fontSize="19" fontFamily="ui-monospace, monospace" fill={c.on ? '#8dffb8' : '#47706a'}>{c.on ? 'ON' : 'OFF'}</text>
          <circle cx="46" cy={-H + 30} r="15" fill="#35505f" stroke="#dfe8ed" strokeWidth="3" />
          <path d={`M46 ${-H + 30}l8-9`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <circle cx="-34" cy="-26" r="8" fill="#d3303a" stroke="#7b1a20" strokeWidth="2" />
          <circle cx="2" cy="-26" r="8" fill="#22303a" stroke="#0d161c" strokeWidth="2" />
          <circle cx="46" cy="-26" r="6" fill={c.on ? '#6dff9c' : '#7f9099'} />
        </g>
      );
    case 'electrode':
      return (
        <g>
          <rect x="-40" y={-H + 14} width="80" height="13" rx="5" fill="#3f5a6c" />
          {[-22, 22].map((x) => (
            <g key={x}>
              <rect x={x - 5} y={-H + 20} width="10" height={H - 22} rx="3" fill={x < 0 ? '#d9dfe3' : '#aab5bc'} stroke="#7f8d96" />
              {x < 0 && c.coating && (
                <g transform={`translate(${x} -6)`}>
                  <rect x="-8" y={-H * 0.42} width="16" height={H * 0.42} rx="5" fill={c.coating} />
                  <Grains colour={c.coating} width={9} height={H * 0.4} count={24} />
                </g>
              )}
            </g>
          ))}
        </g>
      );
    case 'condenser': {
      // A straight water jacket round an inner tube, with inlet (low) and outlet (high).
      return (
        <g>
          <rect x="-9" y={-H} width="18" height={H} rx="6" fill="#e9f5fb" fillOpacity=".45" stroke="#fff" strokeWidth="1.5" />
          <rect x="-26" y={-H + 34} width="52" height={H - 78} rx="20" fill="#9fd4f0" fillOpacity=".42" stroke="#f2fbff" strokeWidth="2.5" />
          <rect x="-18" y={-H + 46} width="7" height={H - 104} rx="3" fill="#fff" fillOpacity=".65" />
          <path d={`M26 ${-H + 56}h26M26 -66h26`} stroke="#e1f3fc" strokeWidth="11" strokeLinecap="round" />
          <path d={`M26 ${-H + 56}h26M26 -66h26`} stroke="#7fbfe2" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    }
    case 'marked_paper':
      return (
        <g>
          <ellipse rx={0.78 * U} ry="17" fill="#fbfbf6" stroke="#cfd6d8" />
          <path d="M-20-7L20 7M20-7L-20 7" stroke="#1c2b35" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'colour_chart':
      return (
        <g>
          <path d={`M-20 0L0 ${-H * 0.5}L20 0`} stroke="#5a6f7d" strokeWidth="6" fill="none" />
          <rect x={-0.82 * U} y={-H} width={1.64 * U} height={H - 16} rx="8" fill="#fdfdfb" stroke="#aebcc5" strokeWidth="2" />
          {[COLOURS.red, COLOURS.orange, COLOURS.yellow, COLOURS.green, COLOURS.blue, COLOURS.purple].map((colour, i) => (
            <rect key={colour} x={-0.72 * U + i * 27} y={-H + 16} width="25" height={H - 56} rx="4" fill={colour} />
          ))}
          <rect x={-0.72 * U} y="-34" width="160" height="5" rx="2" fill="#b9c6cd" />
        </g>
      );
    case 'barometer':
      return (
        <g>
          <rect x="-34" y={-H} width="68" height={H} rx="14" fill="url(#pb-wood)" stroke="#6f4a22" strokeWidth="2" />
          <circle cy={-H * 0.62} r="28" fill="#fdfcf6" stroke="url(#pb-brass)" strokeWidth="6" />
          <path d={`M0 ${-H * 0.62}l11-17`} stroke="#27404f" strokeWidth="3" strokeLinecap="round" />
          <circle cy={-H * 0.62} r="3.5" fill="#27404f" />
          <rect x="-7" y={-H * 0.3} width="14" height={H * 0.2} rx="4" fill="#fdfcf6" stroke="#6f4a22" />
        </g>
      );
    case 'wire_loop':
      return (
        <g>
          <rect x="-6" y={-H} width="12" height={H * 0.5} rx="6" fill="url(#pb-wood)" stroke="#6f4a22" />
          <path d={`M0 ${-H * 0.52}V-12`} stroke="#dfe6ea" strokeWidth="3" />
          <circle cy="-7" r="6" fill="none" stroke="#dfe6ea" strokeWidth="3" />
        </g>
      );
    case 'cobalt_glass':
      return (
        <g>
          <rect x="-34" y={-H} width="68" height={H - 12} rx="6" fill="#2946c4" fillOpacity=".72" stroke="#dfe8fb" strokeWidth="3" />
          <path d={`M-22 ${-H + 12}L8 ${-H + 12}L-18 ${-22}Z`} fill="#fff" opacity=".2" />
          <rect x="-26" y="-13" width="52" height="13" rx="4" fill="url(#pb-wood)" />
        </g>
      );
    case 'weights':
      return (
        <g>
          <rect x="-54" y="-15" width="108" height="15" rx="4" fill="url(#pb-wood)" />
          {[[-34, 30, 40], [3, 24, 30], [33, 18, 22]].map(([x, w, h]) => (
            <g key={x} transform={`translate(${x} -15)`}>
              <rect x={-w! / 2} y={-h!} width={w} height={h} rx="3" fill="url(#pb-brass)" />
              <circle cy={-h! - 5} r="5.5" fill="url(#pb-brass)" />
            </g>
          ))}
        </g>
      );
    case 'test_strip':
      return (
        <g>
          <rect x="-11" y={-H} width="22" height={H} rx="3" fill="#fbf9f1" stroke="#c9c4b4" />
          <rect x="-11" y={-H * 0.45} width="22" height={H * 0.45} rx="3" fill={data.strip ?? COLOURS.red} />
        </g>
      );
    case 'beam_balance': {
      const lean = (data.tilt ?? 0) * 5;
      return (
        <g>
          <path d="M-70 0H70L54-16H-54Z" fill="url(#pb-dark)" />
          <rect x="-6" y={-H + 14} width="12" height={H - 28} fill="url(#pb-steel)" />
          <g transform={`rotate(${-lean} 0 ${-H + 16})`} style={{ transition: 'transform .6s' }}>
            {[0, 9, 18].map((y) => (
              <rect key={y} x="-130" y={-H + 8 + y} width="260" height="5" rx="2" fill="url(#pb-brass)" />
            ))}
            {[40, 72, 96].map((x, i) => (
              <rect key={x} x={x} y={-H + 3 + i * 9} width="12" height="14" rx="2" fill="#2d6f96" />
            ))}
            <path d={`M-118 ${-H + 30}V-64M-118 ${-H + 30}`} stroke="#c9d4da" strokeWidth="3" />
            <path d="M-158-64H-78Q-82-46-118-46T-158-64Z" fill="url(#pb-steel)" />
            {data.bonds ? (
              <g transform="translate(-118 -64)">
                <rect x="-15" y="-30" width="30" height="30" rx="3" fill="url(#pb-brass)" />
                <circle cy="-36" r="6" fill="url(#pb-brass)" />
              </g>
            ) : null}
          </g>
          <circle cy={-H + 16} r="8" fill="url(#pb-brass)" />
          {data.display && (
            <text y="-24" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff" stroke="#13242f" strokeWidth="4" paintOrder="stroke">{data.display}</text>
          )}
        </g>
      );
    }
    case 'molecular_kit': {
      const atoms = (MOLECULE[data.shape ?? ''] ?? []).slice(0, data.bonds ?? 0);
      const R = 92;
      return (
        <g>
          <path d="M-60 0H60L44-13H-44Z" fill="url(#pb-dark)" />
          <rect x="-4" y={-1.05 * U} width="8" height={1.05 * U - 10} fill="url(#pb-steel)" />
          <g transform={`translate(0 ${-1.25 * U})`}>
            {atoms.map(([x, y, back], i) => (
              <path key={i} d={`M0 0L${x * R} ${y * R}`} stroke={back ? '#8fa9ba' : '#e3edf3'} strokeWidth="11" strokeLinecap="round" strokeDasharray={back ? '9 7' : undefined} />
            ))}
            {Array.from({ length: data.lonePairs ?? 0 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 120 + 24})`}>
                <ellipse cy="-44" rx="15" ry="26" fill="#ffe08a" fillOpacity=".4" stroke="#ffe9ae" />
                <circle cx="-5" cy="-50" r="3.5" fill="#fff" />
                <circle cx="5" cy="-50" r="3.5" fill="#fff" />
              </g>
            ))}
            <circle r="31" fill="#2f74c9" />
            <ellipse cx="-9" cy="-11" rx="11" ry="8" fill="#fff" opacity=".55" />
            {atoms.map(([x, y], i) => (
              <g key={i} transform={`translate(${x * R} ${y * R})`}>
                <circle r="22" fill="#e9534c" />
                <ellipse cx="-7" cy="-8" rx="8" ry="5.5" fill="#fff" opacity=".6" />
              </g>
            ))}
            {data.formula && <text y="6" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{data.formula.replace(/\^.*/, '')}</text>}
          </g>
        </g>
      );
    }
    case 'cathode_tube':
      return <CathodeTube item={item} />;
    case 'induction_coil':
      return (
        <g>
          <rect x="-74" y="-16" width="148" height="16" rx="4" fill="url(#pb-wood)" stroke="#6f4a22" strokeWidth="2" />
          {[-50, 38].map((x) => (
            <rect key={x} x={x} y="-82" width="12" height="66" rx="4" fill="#232f38" stroke="#4d6474" />
          ))}
          <rect x="-38" y="-78" width="76" height="58" rx="6" fill="#8c3f20" />
          <path d={Array.from({ length: 15 }, (_, i) => `M${-35 + i * 5}-78V-20`).join('')} stroke="#d98d5f" strokeWidth="1.6" opacity=".75" />
          {[-44, 44].map((x) => (
            <g key={x}>
              <rect x={x - 3} y="-107" width="6" height="26" fill="url(#pb-brass)" />
              <circle cx={x} cy="-111" r="7" fill="url(#pb-brass)" />
            </g>
          ))}
          <path d="M-37-111H-8M37-111H8" stroke="url(#pb-steel)" strokeWidth="4" strokeLinecap="round" />
          {c.on && (
            <path d="M-8-111l5-6 4 11 4-10 3 5" fill="none" stroke="#9fe3ff" strokeWidth="2.5" strokeLinejoin="round">
              <animate attributeName="opacity" values="1;.2;.9;.4;1" dur=".35s" repeatCount="indefinite" />
            </path>
          )}
          <rect x="-70" y="-46" width="5" height="32" fill="url(#pb-steel)" />
          <circle cx="-60" cy="-34" r="6" fill="url(#pb-brass)" />
          <text x="0" y="-4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff8e6">A · B</text>
        </g>
      );
    case 'switch':
      return (
        <g>
          <rect x="-40" y="-13" width="80" height="13" rx="4" fill="#f4f6f4" stroke="#9fb0b9" strokeWidth="2" />
          {[-28, 28].map((x) => (
            <rect key={x} x={x - 5} y="-25" width="10" height="13" rx="2" fill="url(#pb-brass)" />
          ))}
          <g transform={`rotate(${c.on ? 0 : -38} -28 -22)`} style={{ transition: 'transform .3s' }}>
            <rect x="-30" y="-25" width="60" height="6" rx="3" fill="url(#pb-steel)" />
            <circle cx="34" cy="-22" r="8" fill="#22303a" />
          </g>
        </g>
      );
    case 'magnet':
      return (
        <g>
          <rect x="-60" y="-34" width="60" height="32" rx="3" fill="#d3303a" />
          <rect y="-34" width="60" height="32" rx="3" fill="#2f63c4" />
          <rect x="-60" y="-34" width="120" height="8" rx="3" fill="#fff" opacity=".25" />
          <text x="-34" y="-11" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">N</text>
          <text x="34" y="-11" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">S</text>
        </g>
      );
    case 'metal_plate':
      return (
        <g>
          <path d="M-30 0H30L24-10H-24Z" fill="url(#pb-dark)" />
          <rect x="-50" y={-H} width="100" height={H - 10} rx="3" fill="#c77b4a" stroke="#7f4420" strokeWidth="2" />
          <path d={`M-44 ${-H + 8}L30 ${-H + 8}L-20 -18H-44Z`} fill="#fff" opacity=".2" />
          <circle cx="42" cy={-H + 9} r="5" fill="url(#pb-brass)" />
        </g>
      );
    case 'white_tile':
      return (
        <g>
          <path d="M-62 0H62L50-13H-50Z" fill="#fdfefe" stroke="#b9c6cd" strokeWidth="2" />
          <path d="M-62 0H62V5H-62Z" fill="#cfd9de" />
        </g>
      );
    case 'spatula':
      return (
        <g>
          <rect x="-4" y={-H + 28} width="8" height={H - 54} rx="3" fill="url(#pb-steel)" />
          <path d="M-9 0Q-10-26 0-32Q10-26 9 0Z" fill="url(#pb-steel)" stroke="#5e6b75" />
          <rect x="-7" y={-H} width="14" height="32" rx="6" fill="url(#pb-steel)" stroke="#5e6b75" />
        </g>
      );
    case 'tongs':
      return (
        <g fill="none" stroke="#8796a0" strokeWidth="6" strokeLinecap="round">
          <path d={`M-16 ${-H}Q12 ${-H * 0.62} -3 ${-H * 0.5}T-10-3`} />
          <path d={`M16 ${-H}Q-12 ${-H * 0.62} 3 ${-H * 0.5}T10-3`} />
          <circle cy={-H * 0.55} r="5" fill="#dfe6ea" stroke="#5e6b75" strokeWidth="2" />
        </g>
      );
    case 'tube_holder':
      return (
        <g>
          <rect x="-6" y={-H} width="12" height={H * 0.55} rx="5" fill="url(#pb-wood)" stroke="#6f4a22" />
          <path d={`M0 ${-H * 0.45}V-34M0-34Q-22-28-14-10T-4 0M0-34Q22-28 14-10T4 0`} fill="none" stroke="#8796a0" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'clay_triangle':
      return (
        <g>
          <path d="M-46-3L46-3M-46-3L-8-12M46-3L8-12" stroke="#8796a0" strokeWidth="3" />
          <path d="M-30-3H30M-34-6L-12-11M34-6L12-11" stroke="#efe3cd" strokeWidth="8" strokeLinecap="round" />
        </g>
      );
    case 'hot_plate':
      return (
        <g>
          <path d={`M-80 0L-74 ${-H + 12}H74L80 0Z`} fill="url(#pb-case)" stroke="#8fa3b0" strokeWidth="2" />
          <rect x="-72" y={-H} width="144" height="12" rx="5" fill="#33454f" />
          <circle cx="-34" cy="-16" r="10" fill="#35505f" stroke="#dfe8ed" strokeWidth="2" />
          <circle cx="34" cy="-16" r="10" fill="#35505f" stroke="#dfe8ed" strokeWidth="2" />
          <circle cy="-16" r="4" fill={c.on ? '#ff7b54' : '#9aa9b2'} />
        </g>
      );
    case 'filter_paper':
      return (
        <g>
          <ellipse cy="-3" rx="42" ry="10" fill="#fdfcf7" stroke="#cfcbbd" strokeWidth="1.5" />
          <path d="M0-3L30-10M0-3L-30-10" stroke="#dcd8ca" strokeWidth="1.5" />
        </g>
      );
    case 'wash_bottle':
      return (
        <g>
          <path d={`M-36 0Q-40 0-40-8V-92Q-38-112-15-118H15Q38-112 40-92V-8Q40 0 36 0Z`} fill="#eaf3f7" fillOpacity=".85" stroke="#a9bac4" strokeWidth="2" />
          <path d="M-38-70H38V-8Q38-2 34-2H-34Q-38-2-38-8Z" fill="#cfeaf6" opacity=".8" />
          <rect x="-17" y="-134" width="34" height="18" rx="4" fill="#3d7fa6" />
          <path d={`M0-134V${-H + 10}Q0 ${-H} 10 ${-H + 2}L40 ${-H + 22}`} fill="none" stroke="#dbeaf1" strokeWidth="6" strokeLinecap="round" />
          <text y="-34" textAnchor="middle" fontSize="15" fontWeight="700" fill="#2d6f96">H₂O</text>
        </g>
      );
    case 'weighing_boat':
      return (
        <g>
          <path d="M-40-16L-28 0H28L40-16Z" fill="#fbfdfe" stroke="#b9c6cd" strokeWidth="2" />
          <ellipse cy="-15" rx="39" ry="5" fill={c.solid ?? '#eef3f5'} stroke="#cfd9de" />
        </g>
      );
    case 'gas_syringe':
      return (
        <g>
          <rect x="-60" y="-9" width="12" height="9" fill="#33454f" />
          <rect x="24" y="-9" width="12" height="9" fill="#33454f" />
          <rect x="-72" y="-44" width="120" height="35" rx="6" fill="#e6f4fb" fillOpacity=".55" stroke="#f2fbff" strokeWidth="2.5" />
          <path d={Array.from({ length: 10 }, (_, i) => `M${-58 + i * 10}-44v${i % 5 ? 8 : 13}`).join('')} stroke="#39566a" strokeWidth="1.5" />
          <rect x="6" y="-41" width="84" height="29" rx="4" fill="#dfeaf0" fillOpacity=".85" stroke="#9fb4c0" />
          <rect x="88" y="-48" width="8" height="43" rx="3" fill="#9fb4c0" />
          <path d="M-72-26H-94" stroke="#e1f3fc" strokeWidth="8" strokeLinecap="round" />
        </g>
      );
    case 'stopper':
      return (
        <g>
          <path d="M-14 0H14L22-36H-22Z" fill="#a4552f" stroke="#6b3216" strokeWidth="2" />
          <ellipse cy="-36" rx="22" ry="5" fill="#c4714a" />
          <circle cy="-36" r="4" fill="#4d2410" />
        </g>
      );
    case 'voltmeter':
    case 'ph_meter': {
      const ph = kind === 'ph_meter';
      return (
        <g>
          <rect x="-44" y={-H + (ph ? 24 : 0)} width="88" height={H - (ph ? 24 : 0)} rx="9" fill={ph ? 'url(#pb-case)' : '#f2b632'} stroke="#5f6f7a" strokeWidth="2" />
          <rect x="-34" y={-H + (ph ? 36 : 12)} width="68" height="32" rx="4" fill="#cfe0c8" stroke="#5f6f7a" />
          <text y={-H + (ph ? 58 : 34)} textAnchor="middle" fontSize="18" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1f3a2b">{ph ? 'pH' : 'V'}</text>
          <circle cy={-H + (ph ? 92 : 70)} r="13" fill="#27404f" />
          <path d={`M0 ${-H + (ph ? 92 : 70)}l7-8`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          {ph && <path d={`M40 ${-H + 34}C64 ${-H - 6} 74 ${-H + 20} 66-34M66-34V-4`} fill="none" stroke="#27404f" strokeWidth="5" strokeLinecap="round" />}
        </g>
      );
    }
    default:
      return <rect x="-20" y={-H} width="40" height={H} rx="6" fill="url(#pb-case)" />;
  }
}

/** Discharge tube; the beam is drawn only while the engine says the supply is on. */
function CathodeTube({ item }: { item: BenchItem }) {
  const { tube = 'straight', polarity = '', display, glow = '#63ff9a', bend: field } = item.data;
  const on = display === 'on';
  const bend = tube === 'electric' ? (polarity === 'positive_above' ? -52 : 52) : tube === 'magnetic' ? 44 : (field ?? 0) * -48;
  return (
    <g>
      {[-150, 150].map((x) => (
        <path key={x} d={`M${x - 34} 0H${x + 34}L${x + 12}-14V-84H${x - 12}V-14Z`} fill="url(#pb-dark)" />
      ))}
      <g transform="translate(0 -128)">
        <path d="M-212-28H60C100-28 130-62 176-62Q218-62 218 0T176 62C130 62 100 28 60 28H-212Q-228 0-212-28Z" fill="#0c2230" fillOpacity=".55" stroke="#e8f6fd" strokeWidth="3" />
        <ellipse cx="206" rx="13" ry="52" fill={on ? light(glow, 0.35) : '#55766b'} opacity={on ? 0.9 : 0.5} />
        {on && <path d="M-204-22H60C98-22 130-56 176-56Q210-56 211 0T176 56C130 56 98 22 60 22H-204Z" fill={glow} opacity=".16" />}
        <rect x="-204" y="-17" width="11" height="34" rx="3" fill="#cfd8dd" />
        <rect x="-150" y="-24" width="9" height="48" rx="3" fill="#cfd8dd" />
        <path d="M-204 0H-248" stroke="#25313a" strokeWidth="5" />
        {tube === 'electric' && (
          <>
            <rect x="-60" y="-25" width="116" height="6" rx="2" fill="#e0a73d" />
            <rect x="-60" y="19" width="116" height="6" rx="2" fill="#e0a73d" />
            <text x="-2" y="-34" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">{polarity === 'positive_above' ? '+' : '−'}</text>
            <text x="-2" y="48" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">{polarity === 'positive_above' ? '−' : '+'}</text>
          </>
        )}
        {tube === 'magnetic' && (
          <path d="M-40-50h22v34h-22zM18-50h22v34h-22z M-40-66h80v18h-80z" fill="#c43b3b" stroke="#7b1a20" />
        )}
        {on && (
          <g>
            <path d={`M-192 0H-40Q70 0 200 ${bend}`} fill="none" stroke={glow} strokeWidth="13" opacity=".28" />
            <path d={`M-192 0H-40Q70 0 200 ${bend}`} fill="none" stroke="#d8ffe4" strokeWidth="4" strokeDasharray="14 7">
              <animate attributeName="stroke-dashoffset" from="42" to="0" dur=".5s" repeatCount="indefinite" />
            </path>
          </g>
        )}
        {tube === 'cross' && (
          <>
            <path d="M66-24h10v19h17v10H76v19H66V5H49V-5h17z" fill="#cfd8dd" stroke="#6b7c87" />
            {on && <path d="M200-22h8v17h7V5h-7v17h-8V5h-7V-5h7z" fill="#12261c" />}
          </>
        )}
        {tube === 'paddle' && (
          <g transform="translate(20 0)">
            <circle r="5" fill="#cfd8dd" />
            <g>
              {[0, 60, 120].map((a) => (
                <rect key={a} x="-3" y="-24" width="6" height="48" rx="2" fill="#dfe6ea" transform={`rotate(${a})`} />
              ))}
              {on && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.6s" repeatCount="indefinite" />}
            </g>
          </g>
        )}
      </g>
    </g>
  );
}
