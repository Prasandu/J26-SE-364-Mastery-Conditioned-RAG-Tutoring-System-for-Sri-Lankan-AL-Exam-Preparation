import { useEffect, useState, type KeyboardEvent } from 'react';
import {
  holderOf,
  halfWidth,
  heightOf,
  labelRows,
  nameOf,
  nameX,
  onShelf,
  SHELF,
  standsOf,
  type BenchItem,
  type BenchScene,
  type Extent,
  type Stand,
  type Vec3,
} from './benchModel';
import { mouthOf, type Effect, type Frame } from './choreography';
import { BenchPaints, Instrument2D, U } from './Instrument2D';

export const VIEW = { width: 1280, height: 690 };
const BENCH_Y = 585;
const DEPTH = 52;
const px = (p: Vec3): readonly [number, number] => [
  VIEW.width / 2 + p[0] * U,
  BENCH_Y + p[2] * DEPTH - p[1] * U,
];

export interface BenchViewProps {
  frame: Frame;
  /** Places at rest, for racks and holders that stay when an instrument is lifted. */
  rest: BenchScene;
  /** The used part of the bench over the whole practical; it frames the view. */
  extent: Extent;
  /** Instrument to point out (the next one in guided practice). */
  hint: string | null;
  selected: string | null;
  onPick: (id: string) => void;
  label: string;
}

/** The laboratory around the bench. Scenery only. */
function Room() {
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="pb-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#1d5675" />
          <stop offset="1" stopColor="#123a53" />
        </linearGradient>
        <radialGradient id="pb-lamp" cx=".5" cy="0" r=".9">
          <stop offset="0" stopColor="#dff4ff" stopOpacity=".42" />
          <stop offset="1" stopColor="#dff4ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pb-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd0f4" />
          <stop offset="1" stopColor="#e9f8ff" />
        </linearGradient>
        <linearGradient id="pb-top" x2="0" y2="1">
          <stop offset="0" stopColor="#8ea7b6" />
          <stop offset="1" stopColor="#d5e1e8" />
        </linearGradient>
        <linearGradient id="pb-front" x2="0" y2="1">
          <stop offset="0" stopColor="#47647a" />
          <stop offset="1" stopColor="#223a4b" />
        </linearGradient>
        <pattern id="pb-tiles" width="64" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 0H64M0 0V40" stroke="#fff" strokeOpacity=".06" strokeWidth="2" />
        </pattern>
      </defs>
      <rect x="-2000" y="-2000" width="5280" height="2002" fill="#1d5675" />
      <rect x="-2000" width="5280" height="500" fill="url(#pb-wall)" />
      <rect x="-2000" y="248" width="5280" height="252" fill="url(#pb-tiles)" />
      {/* window */}
      <g transform="translate(60 44)">
        <rect x="-10" y="-10" width="252" height="212" rx="8" fill="#e6eef2" opacity=".85" />
        <rect width="230" height="190" fill="url(#pb-sky)" />
        <path d="M0 150Q50 112 104 140T230 128V190H0Z" fill="#6fae7c" />
        <path d="M0 168Q70 146 130 164T230 156V190H0Z" fill="#4d8f63" />
        <ellipse cx="66" cy="48" rx="34" ry="11" fill="#fff" opacity=".8" />
        <ellipse cx="92" cy="41" rx="24" ry="13" fill="#fff" opacity=".8" />
        <path d="M115 0V190M0 95H230" stroke="#e6eef2" strokeWidth="8" />
        <rect x="-18" y="200" width="266" height="13" rx="4" fill="#f4f8fa" />
      </g>
      {/* shelf with stock glassware, out of focus */}
      <g transform="translate(900 0)" filter="url(#pb-blur)" opacity=".62">
        <rect y="206" width="330" height="12" fill="#c8d6df" />
        <rect x="14" y="140" width="44" height="66" rx="8" fill="#8a4b1c" />
        <rect x="26" y="126" width="20" height="16" fill="#22323e" />
        <rect x="74" y="150" width="40" height="56" rx="8" fill="#9b5a25" />
        <path d="M140 206L160 150V128H176V150L196 206Z" fill="#bfe3f4" />
        <path d="M146 190L152 176H184L190 206H142Z" fill="#3f86d8" />
        <rect x="216" y="136" width="24" height="70" rx="4" fill="#cfe9f5" />
        <rect x="216" y="166" width="24" height="40" rx="4" fill="#e3b43c" />
        <rect x="262" y="146" width="48" height="60" rx="6" fill="#cfe9f5" />
        <rect x="262" y="174" width="48" height="32" rx="6" fill="#c95b7b" />
        <rect y="92" width="330" height="10" fill="#c8d6df" />
        <rect x="40" y="36" width="26" height="56" rx="4" fill="#dfeaf0" />
        <rect x="76" y="28" width="22" height="64" rx="3" fill="#e0725c" />
        <rect x="100" y="34" width="20" height="58" rx="3" fill="#4f9d86" />
        <rect x="122" y="26" width="24" height="66" rx="3" fill="#e7c35c" />
        <rect x="220" y="44" width="70" height="48" rx="8" fill="#cfdde5" />
      </g>
      {/* services rail */}
      <rect x="-2000" y="440" width="5280" height="16" fill="#0e2c3f" opacity=".5" />
      <rect width={VIEW.width} height="500" fill="url(#pb-lamp)" />
      {/* bench */}
      <path d="M-2000 486H3280V650H-2000Z" fill="url(#pb-top)" />
      <rect x="-2000" y="484" width="5280" height="12" fill="#0c2434" opacity=".34" />
      <path d="M-2000 646H3280V2000H-2000Z" fill="url(#pb-front)" />
      <rect x="-2000" y="644" width="5280" height="6" fill="#f3f8fa" />
    </g>
  );
}

/** Racks, blocks and rings stay on the bench while their instrument is being used. */
function Holder({ item }: { item: BenchItem }) {
  const holder = item.y > 0.1 && item.kind !== 'separating_funnel' ? null : holderOf(item.kind);
  if (!holder || holder === 'block' || Math.abs(item.tilt) > 0.1) return null;
  const [x, y] = px([item.x, 0, item.z]);
  const half = halfWidth(item.kind) * U;
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      {holder === 'rack' ? (
        <>
          <rect x={-half - 26} y="-104" width={half * 2 + 52} height="15" rx="4" fill="url(#pb-wood)" stroke="#7d5325" />
          <rect x={-half - 22} y="-92" width="10" height="92" fill="#a8743a" />
          <rect x={half + 12} y="-92" width="10" height="92" fill="#a8743a" />
          <rect x={-half - 30} y="-9" width={half * 2 + 60} height="15" rx="4" fill="url(#pb-wood)" stroke="#7d5325" />
        </>
      ) : (
        <>
          <rect x="-64" y="-12" width="110" height="12" rx="4" fill="url(#pb-dark)" />
          <rect x="-58" y={-2.5 * U} width="9" height={2.5 * U - 6} rx="4" fill="url(#pb-steel)" />
          <path d={`M-54 ${-1.72 * U}H-20`} stroke="#8fa0ab" strokeWidth="7" />
          <ellipse cy={-1.72 * U} rx="32" ry="7" fill="none" stroke="#7d8e99" strokeWidth="6" />
        </>
      )}
    </g>
  );
}

/** One stand for the hand tools. Its front is drawn over them, so they stand in it. */
function ToolStand({ stand, front = false }: { stand: Stand; front?: boolean }) {
  const [x1, y] = px([stand.left, 0, stand.z]);
  const [x2] = px([stand.right, 0, stand.z]);
  if (front)
    return (
      <g aria-hidden="true" pointerEvents="none">
        <path d={`M${x1 - 5} ${y + 7}L${x1} ${y - 30}H${x2}L${x2 + 5} ${y + 7}Z`} fill="url(#pb-wood)" stroke="#7d5325" />
        <path d={`M${x1 + 4} ${y - 25}H${x2 - 4}`} stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
      </g>
    );
  return (
    <g aria-hidden="true">
      <path d={`M${x1} ${y - 29}L${x1 + 6} ${y - 42}H${x2 - 6}L${x2} ${y - 29}Z`} fill="#a8743a" stroke="#7d5325" />
      {stand.slots.map((x) => (
        <ellipse key={x} cx={px([x, 0, 0])[0]} cy={y - 35} rx="13" ry="4" fill="#3d2712" />
      ))}
    </g>
  );
}

function EffectView({ effect }: { effect: Effect }) {
  const [x1, y1] = px(effect.from);
  const [x2, y2] = px(effect.to);
  switch (effect.type) {
    case 'stream':
      return (
        <g>
          <path d={`M${x1} ${y1}Q${x2} ${y1 + 4} ${x2} ${Math.min(y2, y1 + 30)}V${y2}`} fill="none" stroke={effect.colour} strokeWidth="9" strokeLinecap="round" opacity=".9" />
          <path d={`M${x1} ${y1}Q${x2} ${y1 + 4} ${x2} ${Math.min(y2, y1 + 30)}V${y2}`} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="12 9" opacity=".75">
            <animate attributeName="stroke-dashoffset" from="42" to="0" dur=".45s" repeatCount="indefinite" />
          </path>
          <ellipse cx={x2} cy={y2} rx="15" ry="4" fill="none" stroke="#fff" opacity=".7" />
        </g>
      );
    case 'drops':
      return (
        <g fill={effect.colour} stroke="#fff" strokeWidth="1">
          {[0, 0.33, 0.66].map((delay) => (
            <path key={delay} d="M0-8C6 0 6 7 0 7S-6 0 0-8Z">
              <animateTransform attributeName="transform" type="translate" from={`${x1} ${y1}`} to={`${x2} ${y2}`} dur=".75s" begin={`${-delay * 0.75}s`} repeatCount="indefinite" />
            </path>
          ))}
        </g>
      );
    case 'steam':
    case 'frost':
      return (
        <g fill={effect.colour} filter="url(#pb-blur)" opacity=".6">
          {[-0.6, -0.2, 0.2, 0.6].map((u, i) => (
            <ellipse key={u} cx={x1 + u * effect.to[0] * U} cy={y1} rx="17" ry="12">
              <animate attributeName="cy" from={y1} to={effect.type === 'steam' ? y1 - 130 : y1 + 60} dur="1.7s" begin={`${i * -0.42}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;.9;0" dur="1.7s" begin={`${i * -0.42}s`} repeatCount="indefinite" />
            </ellipse>
          ))}
        </g>
      );
    case 'gas':
      return (
        <g fill={effect.colour} opacity=".85">
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} r={5 + (i % 3) * 2} stroke="#fff" strokeOpacity=".7">
              <animateTransform attributeName="transform" type="translate" from={`${x1} ${y1}`} to={`${x2 + ((i % 3) - 1) * 8} ${y2}`} dur="1.2s" begin={`${i * -0.2}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </g>
      );
    case 'sparks':
      return (
        <path d={`M${x1} ${y1}C${x1} ${y1 - 70} ${x2} ${y2 - 90} ${x2} ${y2}`} fill="none" stroke={effect.colour} strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round">
          <animate attributeName="stroke-dashoffset" from="40" to="0" dur=".4s" repeatCount="indefinite" />
        </path>
      );
    case 'glow':
      return (
        <ellipse cx={x1} cy={y1} rx={effect.to[0] * U + 24} ry={effect.to[1] * U + 22} fill={effect.colour} fillOpacity=".16" stroke={effect.colour} strokeWidth="3" strokeDasharray="10 8">
          <animateTransform attributeName="transform" type="rotate" from={`0 ${x1} ${y1}`} to={`4 ${x1} ${y1}`} dur=".8s" repeatCount="indefinite" />
        </ellipse>
      );
  }
}

/** Size of a name on the screen, in pixels. */
const NAME = 12.5;
/** Width of a letter and height of a line, as parts of the letter size. */
const LETTER = 0.56;
const LINE = 1.6;

/** Moves in close to the instruments in use and fills the shape of the screen exactly. */
function useView(extent: Extent) {
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const [box, setBox] = useState({ width: VIEW.width, height: VIEW.height });
  useEffect(() => {
    if (!svg || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(([entry]) => {
      const seen = entry?.contentRect;
      if (seen && seen.width > 0 && seen.height > 0) setBox({ width: seen.width, height: seen.height });
    });
    watch.observe(svg);
    return () => watch.disconnect();
  }, [svg]);
  const aspect = box.width / box.height;
  const wide = (extent.right - extent.left + 0.7) * U;
  // Room below the bench edge for up to four lines of names, whatever the size of the screen.
  const below = (width: number) => 34 + Math.min(130, ((NAME * width) / box.width) * LINE * 4);
  const tall = (extent.top + 0.75) * U;
  const first = Math.max(wide, tall * aspect, 480);
  const width = Math.max(wide, (tall + below(first)) * aspect, 480);
  const height = width / aspect;
  const x = VIEW.width / 2 + ((extent.left + extent.right) / 2) * U - width / 2;
  return [setSvg, { x, y: BENCH_Y + below(first) - height, width, height, font: (NAME * width) / box.width }] as const;
}

/** The 2D laboratory. Every instrument is a button, so it works by touch and keyboard. */
export function Bench2D({ frame, rest, extent, hint, selected, onPick, label }: BenchViewProps) {
  const [setSvg, view] = useView(extent);
  const items = [...frame.scene.items].sort((a, b) => a.z - b.z || Number(b.decor ?? 0) - Number(a.decor ?? 0));
  const { font } = view;
  const named = rest.items.filter((i) => !i.decor && i.label && !onShelf(i));
  const shelved = rest.items.filter(onShelf);
  const size = (item: BenchItem) => (nameOf(item).length * LETTER + 1.1) * font;
  // Names near the edge of the screen are moved in, so that they can be read whole.
  const nameAt = (item: BenchItem) => {
    const half = size(item) / 2 + 4;
    return Math.min(view.x + view.width - half, Math.max(view.x + half, px([nameX(item), 0, 0])[0]));
  };
  const inRows = (list: readonly BenchItem[]) =>
    labelRows(
      list.map((i) => ({ id: i.id, x: nameAt(i), width: size(i) })),
      font / 4,
    );
  const rows = inRows(named);
  const shelfRows = inRows(shelved);
  const board = px([0, SHELF.y, SHELF.z])[1];
  const stands = rest.stands ?? standsOf(rest.items);
  // Instruments standing in a bath or flask are drawn before the glass in front of them.
  const press = (id: string) => (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onPick(id);
  };
  return (
    <svg ref={setSvg} className="practical-bench" viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} role="group" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <BenchPaints />
      <Room />
      {rest.shelf && (
        <g aria-hidden="true">
          {[rest.shelf.left + 0.15, rest.shelf.right - 0.15].map((x) => (
            <path key={x} d={`M${px([x, 0, 0])[0]} ${board}V${BENCH_Y - 99}`} stroke="#7d5325" strokeWidth="9" />
          ))}
          <rect x={px([rest.shelf.left, 0, 0])[0]} y={board - 4} width={(rest.shelf.right - rest.shelf.left) * U} height="14" rx="4" fill="url(#pb-wood)" stroke="#7d5325" />
        </g>
      )}
      {rest.items.map((item) => (
        <Holder key={item.id} item={item} />
      ))}
      {stands.map((stand) => (
        <ToolStand key={stand.left} stand={stand} />
      ))}
      {rows &&
        named.map((item) => {
          const x = px([nameX(item), 0, 0])[0];
          return <path key={item.id} aria-hidden="true" d={`M${x} ${BENCH_Y + 8}V${BENCH_Y + 22 + font * 0.8 + rows.get(item.id)! * font * LINE}`} stroke="#0d2536" strokeOpacity=".5" strokeWidth={font * 0.09} />;
        })}
      {items.map((item) => {
        const [x, y] = px([item.x, item.y, item.z]);
        const H = heightOf(item.kind) * U;
        const half = Math.max(24, halfWidth(item.kind) * U);
        const lift = Math.max(0, item.y);
        const body = item.path ? (
          <Tubing path={item.path} />
        ) : null;
        if (item.decor)
          return (
            <g key={item.id} transform={`translate(${x} ${y})`} aria-hidden="true">
              <Instrument2D item={item} />
            </g>
          );
        const [lx, ly] = item.path && item.kind === 'delivery_tube' ? px(item.path[1]!) : px(mouthOf(item));
        return (
          <g
            key={item.id}
            className="practical-item"
            data-instrument={item.id}
            data-hint={hint === item.id || undefined}
            role="button"
            tabIndex={0}
            aria-label={item.label}
            aria-pressed={selected === item.id}
            onClick={() => onPick(item.id)}
            onKeyDown={press(item.id)}
          >
            <title>{item.label}</title>
            {!item.path && lift < 2 && (
              <ellipse cx={x} cy={px([0, 0, item.z])[1] + 3} rx={half + 12} ry="10" fill="url(#pb-shadow)" opacity={1 - lift / 2.4} />
            )}
            {body}
            {item.kind !== 'delivery_tube' && (
              <g transform={`translate(${x} ${y}) rotate(${(-item.tilt * 180) / Math.PI} 0 ${-H / 2})`}>
                <rect className="practical-item__hit" x={-half - 8} y={-H - 8} width={half * 2 + 16} height={H + 14} rx="14" />
                <Instrument2D item={item} />
              </g>
            )}
            {hint === item.id && (
              <g className="practical-item__arrow" transform={`translate(${lx} ${Math.max(56, Math.min(ly, y - (item.path ? 0 : H / 2)) - 22)})`} aria-hidden="true">
                <path d="M0 0L-15-20H-6V-40H6V-20H15Z" fill="#ffd44d" stroke="#5b4300" strokeWidth="2" strokeLinejoin="round" />
              </g>
            )}
            {item.label && (
              <Name
                text={nameOf(item)}
                x={nameAt(rest.items.find((i) => i.id === item.id) ?? item)}
                y={
                  shelfRows?.has(item.id)
                    ? board + 12 + font * 0.8 + shelfRows.get(item.id)! * font * LINE
                    : BENCH_Y + 22 + font * 0.8 + (rows?.get(item.id) ?? 0) * font * LINE
                }
                width={size(item)}
                font={font}
                always={rows !== null}
              />
            )}
          </g>
        );
      })}
      {stands.map((stand) => (
        <ToolStand key={stand.left} stand={stand} front />
      ))}
      {frame.scene.wires?.map((wire, i) => {
        const [a, b, c, d] = wire.path.map((p) => px(p).join(' '));
        return (
          <g key={i} aria-hidden="true" pointerEvents="none" fill="none" strokeLinecap="round">
            <path d={`M${a}C${b} ${c} ${d}`} stroke="#0d1b25" strokeOpacity=".35" strokeWidth="8" transform="translate(2 4)" />
            <path d={`M${a}C${b} ${c} ${d}`} stroke={wire.colour} strokeWidth="5" />
          </g>
        );
      })}
      <g aria-hidden="true" pointerEvents="none">
        {frame.effects.map((effect, i) => (
          <EffectView key={`${effect.type}${i}`} effect={effect} />
        ))}
      </g>
    </svg>
  );
}

/** The name of an instrument, below it on the edge of the bench. */
function Name({ text, x, y, width, font, always }: { text: string; x: number; y: number; width: number; font: number; always: boolean }) {
  return (
    <g className="practical-item__label" data-always={always || undefined} aria-hidden="true">
      <rect x={x - width / 2} y={y - font * 0.72} width={width} height={font * 1.44} rx={font * 0.4} />
      <text x={x} y={y + font * 0.35} textAnchor="middle" fontSize={font}>{text}</text>
    </g>
  );
}

function Tubing({ path }: { path: readonly Vec3[] }) {
  const d = `M${path.map((p) => px(p).join(' ')).join('L')}`;
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path className="practical-item__hit-line" d={d} strokeWidth="34" />
      <path d={d} stroke="#e6f5fc" strokeWidth="13" strokeOpacity=".8" />
      <path d={d} stroke="#6f9ab2" strokeWidth="8" strokeOpacity=".55" />
      <path d={d} stroke="#fff" strokeWidth="2.5" strokeOpacity=".9" transform="translate(-2 -2)" />
    </g>
  );
}
