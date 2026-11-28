import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { applyOverrides } from '../../src/core/presets';
import { generatePdf } from '../../src/render/generate';
import { fontSource } from '../support/fonts';

describe('PDF generation progress', () => {
  it('reports rising fractions from layout to the rendered file', async () => {
    const config = applyOverrides(DEFAULT_CONFIG, {
      header: { enabled: true, title: '汉字练习', labels: 'both' },
    });
    const fractions: number[] = [];
    await generatePdf(config, fontSource, {}, (fraction) => fractions.push(fraction));
    expect(fractions[0]).toBe(0.1);
    expect(fractions.at(-1)).toBe(0.95);
    expect(fractions).toEqual([...fractions].sort((a, b) => a - b));
    expect(fractions.length).toBeGreaterThan(3);
  });
});
