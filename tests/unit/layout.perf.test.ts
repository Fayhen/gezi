import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { layout } from '../../src/core/layout';
import { resolvePreset } from '../../src/core/presets';

const BUDGET_MS = 5;
const WARMUP_RUNS = 10;
const MEASURED_RUNS = 50;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? Number.POSITIVE_INFINITY;
}

describe('layout performance', () => {
  it(`lays out an A4 page of 9 mm cells in under ${BUDGET_MS} ms`, () => {
    const config = resolvePreset('composition-420-tian');
    for (let run = 0; run < WARMUP_RUNS; run++) layout(config);
    const timings = Array.from({ length: MEASURED_RUNS }, () => {
      const start = performance.now();
      layout(config);
      return performance.now() - start;
    });
    const medianMs = median(timings);
    console.info(`layout() median: ${medianMs.toFixed(3)} ms`);
    expect(medianMs).toBeLessThan(BUDGET_MS);
  });
});
