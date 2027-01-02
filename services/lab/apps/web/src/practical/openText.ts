import type { TFunction } from 'i18next';
import type { Sight } from '../engine/localAdapter';

/** Everyday name of a drawn colour, so what is on the screen is also in words. */
export function colourName(hex: string, t: TFunction): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  if (max > 0.88 && span < 0.15) return t('open.tint.colourless');
  const hue = ((max === r ? ((g - b) / span) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4) * 60 + 360) % 360;
  const name =
    hue >= 335 || hue < 14 ? (max > 0.85 && span < 0.55 ? 'pink' : 'red') : hue < 42 ? (max < 0.72 ? 'brown' : 'orange') : hue < 66 ? 'yellow' : hue < 172 ? 'green' : hue < 248 ? 'blue' : hue < 300 ? 'purple' : 'pink';
  const colour = t(`open.tint.${name}`);
  return span < 0.34 ? t('open.shade.pale', { colour }) : max < 0.7 && span > 0.4 && name !== 'brown' ? t('open.shade.deep', { colour }) : colour;
}

export function sightText(sight: Sight, t: TFunction, number: Intl.NumberFormat): string {
  switch (sight.kind) {
    case 'precipitate':
    case 'dissolves':
    case 'settles':
    case 'coating':
      return t(`open.sight.${sight.kind}${'brief' in sight && sight.brief ? '_brief' : ''}`, { formula: sight.formula, colour: t(`open.solid.${sight.word}`) });
    case 'metal_used':
    case 'metal_left':
      return t(`open.sight.${sight.kind}`, { formula: sight.formula });
    case 'colour':
      return t('open.sight.colour', { from: colourName(sight.from, t), to: colourName(sight.to, t) });
    case 'gas':
      return t(`open.gas.${sight.gas}`, { how: t(`open.vigour.${sight.vigour}`) });
    case 'warmer':
    case 'cooler':
      return t(`open.sight.${sight.kind}`, { by: number.format(sight.by) });
    case 'test':
      return t(`open.test.${sight.test}.${sight.result}`);
    default:
      return t(`open.sight.${sight.kind}`);
  }
}
