import { describe, expect, it } from 'vitest';
import { resolvePreset } from '../../src/core/presets';
import { renderConfig } from '../support/render';

const BUDGET_MS = 1000;
const RUNS = 5;

describe('PDF performance', () => {
  it('generates 10 pages of the 420-cell sheet in under 1 s (SPEC-00)', async () => {
    const config = { ...resolvePreset('composition-420-tian'), pages: 10 };
    await renderConfig(config);
    const timings: number[] = [];
    for (let run = 0; run < RUNS; run++) {
      const start = performance.now();
      await renderConfig(config);
      timings.push(performance.now() - start);
    }
    const median = timings.sort((a, b) => a - b)[Math.floor(RUNS / 2)] ?? Number.POSITIVE_INFINITY;
    expect(median).toBeLessThan(BUDGET_MS);
  });
});
