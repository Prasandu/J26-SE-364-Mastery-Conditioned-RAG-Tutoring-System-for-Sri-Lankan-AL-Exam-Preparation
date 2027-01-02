import { describe, expect, it } from 'vitest';
import { moveBenchAssembly } from '../workbench/benchLayout';

describe('bench arrangement boundary', () => {
  it('moves a connected rig within the worktop without changing relative positions or unrelated tools', () => {
    const nodes = [
      { id: 'tube', x: -3, z: 0 },
      { id: 'stand', x: -3.4, z: -0.3 },
      { id: 'collector', x: 2.2, z: 0 },
      { id: 'rod', x: 3.4, z: 0 },
    ];
    const offsets = moveBenchAssembly(nodes, {}, 'tube', { x: 30, z: 30 }, [
      'tube',
      'stand',
      'collector',
    ]);
    expect(offsets.tube).toEqual(offsets.stand);
    expect(offsets.tube).toEqual(offsets.collector);
    expect(offsets.rod).toBeUndefined();
    for (const node of nodes.filter((n) => n.id !== 'rod')) {
      expect(node.x + offsets[node.id]!.x).toBeLessThanOrEqual(4.45);
      expect(node.z + offsets[node.id]!.z).toBeLessThanOrEqual(1.1);
    }
    expect(nodes[0]!.x).toBe(-3);
  });
});
