import type { VesselKind } from '../engine/localAdapter';
import presets from '../../../../content/library/open-bench.v1.json';

export interface OpenPreset {
  vessel: VesselKind;
  /** Chemicals of this practical, offered first. Empty: the whole shelf. */
  reagents: readonly string[];
}
export const EMPTY_PRESET: OpenPreset = { vessel: 'boiling_tube', reagents: [] };
/** Null for practicals with no mixing in them, such as cathode rays or molecular models. */
export const presetFor = (number: number): OpenPreset | null =>
  (presets.practicals as Record<string, OpenPreset>)[String(number)] ?? null;
