import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Font } from '@cantoo/fontkit';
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

  it('names the Modified Versions and says the authors do not endorse them (OFL §4)', () => {
    expect(license).toContain('Gezi Sans is Source Sans 3 and Gezi Model Kai is LXGW WenKai GB');
    expect(license).toContain('Neither Adobe, Google nor LXGW endorses these Modified');
  });

  it('carries the copyright notice of every font the site serves', () => {
    for (const file of LICENSE_SAMPLES) {
      const { copyright } = openFont(readFileSync(file));
      expect(copyright, file).toBeTruthy();
      expect(license, file).toContain((copyright ?? '').replace(/\r/g, ''));
    }
  });
});

type NameTable = { name: { records: unknown } };

function nameStrings(records: unknown): string[] {
  if (typeof records === 'string') return [records];
  if (records === null || typeof records !== 'object') return [];
  return Object.values(records).flatMap(nameStrings);
}

// Uma fonte pode declarar os nomes reservados só no arquivo de licença, fora da tabela name.
const KNOWN_RESERVED_NAMES = ['LXGW', '霞鹜', '霞鶩', '落霞孤鹜', '落霞孤鶩', 'Source'];
// A LXGW WenKai 1.311 do Fontsource não reserva nome nenhum (issue #68 a troca pela GB).
const WITHOUT_RESERVED_NAMES = ['ui-kai.woff2'];

function declaredReservedNames(copyright: string): string[] {
  const clause = copyright.match(/Reserved Font Names? (.*)/s)?.[1] ?? '';
  return [...clause.matchAll(/['‘’"]([^'‘’"]+)['‘’"]/g)].map(([, name]) => name ?? '');
}

function fontFiles(dir: string, extension: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith(extension))
    .map((file) => join(dir, file));
}

function namesUsingReservedNames(file: string, font: Font): string[] {
  const known = WITHOUT_RESERVED_NAMES.some((name) => file.endsWith(name))
    ? []
    : KNOWN_RESERVED_NAMES;
  const reserved = [...declaredReservedNames(font.copyright ?? ''), ...known];
  return nameStrings((font as unknown as NameTable).name.records).filter(
    (text) => text !== font.copyright && reserved.some((name) => text.includes(name)),
  );
}

describe('fonts cut or converted by the build', () => {
  const files = [...fontFiles(FONTS, '.ttf'), ...fontFiles(GENERATED_STYLES, '.woff2')];

  it('keep a Reserved Font Name only in the copyright notice, as the OFL requires', () => {
    expect(files.length).toBeGreaterThan(100);
    const fonts = files.map((file) => ({ file, font: openFont(readFileSync(file)) }));
    const withReservedNames = fonts.filter(
      ({ font }) => declaredReservedNames(font.copyright ?? '').length > 0,
    );
    expect(withReservedNames.length).toBeGreaterThan(0);
    for (const { file, font } of fonts)
      expect(namesUsingReservedNames(file, font), file).toEqual([]);
  });

  it('carry the license in their own metadata, for a file downloaded on its own', () => {
    for (const file of files) {
      const font = openFont(readFileSync(file));
      expect(font.getName('license'), file).toContain('SIL Open Font License, Version 1.1');
      expect(font.getName('licenseURL'), file).toBe('https://openfontlicense.org');
    }
  });
});
