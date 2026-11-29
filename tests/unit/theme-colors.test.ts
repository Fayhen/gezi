import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_COLORS } from '../../src/styles/theme-colors';

const tokens = readFileSync(join(import.meta.dirname, '../../src/styles/tokens.css'), 'utf8');
const surfaces = [...tokens.matchAll(/--gz-surface:\s*(#[0-9A-Fa-f]{6})/g)].map(
  (match) => match[1],
);

describe('theme colours', () => {
  it('copy --gz-surface from tokens.css, light then dark', () => {
    expect(surfaces[0]).toBe(THEME_COLORS.light);
    expect(surfaces[1]).toBe(THEME_COLORS.dark);
  });
});
