import { describe, expect, it } from 'vitest';
import { saddlePatchTile, seededRandom } from './saddlePatches';

describe('saddle-patch pattern', () => {
  it('is deterministic: the same seed gives the same tile', () => {
    expect(saddlePatchTile(2009)).toEqual(saddlePatchTile(2009));
    expect(saddlePatchTile(2009)).not.toEqual(saddlePatchTile(2010));
  });

  it('produces finite, closed paths in the two allowed tones', () => {
    const tile = saddlePatchTile(2009);
    expect(tile.length).toBeGreaterThan(0);
    for (const p of tile) {
      expect(p.d).toMatch(/^M.*Z$/);
      expect(p.d).not.toMatch(/NaN|Infinity/);
      expect(['fog', 'paper']).toContain(p.tone);
    }
  });

  it('seededRandom stays in [0, 1)', () => {
    const r = seededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
