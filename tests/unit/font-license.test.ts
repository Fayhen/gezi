import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { openFont } from '@/render/font-file';

const ROOT = join(import.meta.dirname, '..', '..');
const FONTS = join(ROOT, 'public', 'fonts');
const GENERATED_STYLES = join(ROOT, 'src', 'styles', 'generated');
const LICENSE_SAMPLES = [
  join(FONTS, 'ui-latin.ttf'),
  join(FONTS, 'ui-cjk-0.ttf'),
  join(GENERATED_STYLES, 'ui-kai.woff2'),
  join(FONTS, 'model', 'model-0.ttf'),
];

describe('OFL.txt served next to the fonts', () => {
  const license = readFileSync(join(FONTS, 'OFL.txt'), 'utf8');

  it('carries the full SIL Open Font License 1.1', () => {
    expect(license).toContain('SIL OPEN FONT LICENSE Version 1.1');
    expect(license).toContain('TERMINATION');
    expect(license).not.toContain('\r');
  });

  it('carries the copyright notice of every font the site serves', () => {
    for (const file of LICENSE_SAMPLES) {
      const { copyright } = openFont(readFileSync(file));
      expect(copyright, file).toBeTruthy();
      expect(license, file).toContain((copyright ?? '').replace(/\r/g, ''));
    }
  });
});
